const express = require('express');
const pool = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// ── LIST ──────────────────────────────────────────────────────────────────────
router.get('/', requireAuth, async (req, res) => {
  const { status, search } = req.query;
  let query = `
    SELECT p.id, p.title, p.authors, p.journal, p.year, p.doi, p.status,
           p.created_at, p.updated_at, u.name AS created_by_name,
           COUNT(pd.id) AS dataset_count
    FROM publications p
    LEFT JOIN users u ON u.id = p.created_by
    LEFT JOIN publication_datasets pd ON pd.publication_id = p.id
    WHERE 1=1
  `;
  const params = [];
  let idx = 1;
  if (status) { query += ` AND p.status = $${idx++}`; params.push(status); }
  if (search) { query += ` AND (p.title ILIKE $${idx} OR p.authors ILIKE $${idx++})`; params.push(`%${search}%`); }
  query += ' GROUP BY p.id, u.name ORDER BY p.updated_at DESC';

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener publicaciones' });
  }
});

// ── CREATE ────────────────────────────────────────────────────────────────────
router.post('/', requireAuth, async (req, res) => {
  const { title, authors = '', journal = '', year, doi = '', abstract = '', status = 'draft' } = req.body;
  if (!title) return res.status(400).json({ error: 'El título es requerido' });
  try {
    const result = await pool.query(
      `INSERT INTO publications (title, authors, journal, year, doi, abstract, status, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [title, authors, journal, year || null, doi, abstract, status, req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear publicación' });
  }
});

// ── SCOPUS SEARCH ─────────────────────────────────────────────────────────────
// Scopus finds the papers; Crossref (free, no key) supplies the full author list, because the
// Scopus STANDARD view only returns the first author.
const SCOPUS_QUERY = [
  'AU-ID(57206894689)',                              // Gajardo-Parra, Nicolás
  'AU-ID(56619042400)',                              // Canales, Roberto
  '(AUTHLASTNAME(Cea-Klapp) AND AUTHFIRST(E))',      // Cea-Klapp, Esteban
].join(' OR ');
const SCOPUS_FIELDS = 'dc:identifier,dc:title,dc:creator,prism:publicationName,prism:coverDate,prism:doi';
const SCOPUS_PAGE = 25;

async function scopusSearchAll(apiKey) {
  const entries = [];
  for (let start = 0; start < 1000; start += SCOPUS_PAGE) {
    const params = new URLSearchParams({
      query: SCOPUS_QUERY, field: SCOPUS_FIELDS, sort: '-coverDate',
      count: String(SCOPUS_PAGE), start: String(start),
    });
    const r = await fetch(`https://api.elsevier.com/content/search/scopus?${params}`, {
      headers: { 'X-ELS-APIKey': apiKey, Accept: 'application/json' },
      signal: AbortSignal.timeout(15000),
    });
    if (!r.ok) throw new Error(`Scopus respondió ${r.status}`);
    const sr = (await r.json())['search-results'] || {};
    const page = (sr.entry || []).filter(e => !e.error);
    entries.push(...page);
    if (page.length < SCOPUS_PAGE || entries.length >= Number(sr['opensearch:totalResults'] || 0)) break;
  }
  return entries;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function crossrefAuthors(doi) {
  try {
    let r;
    for (let attempt = 0; attempt < 3; attempt++) {
      r = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
        headers: { 'User-Agent': 'STEP-intranet/1.0 (https://step-group.github.io/step-webpage/)' },
        signal: AbortSignal.timeout(8000),
      });
      if (r.status !== 429) break;        // rate-limited: back off and retry
      await sleep(1000 * (attempt + 1));
    }
    if (!r.ok) return null;
    const { message } = await r.json();
    const names = (message.author || [])
      .map(a => a.family ? (a.given ? `${a.family}, ${a.given}` : a.family) : a.name)
      .filter(Boolean);
    return names.length ? names.join('; ') : null;
  } catch {
    return null;
  }
}

// Runs fn over items with at most `limit` requests in flight.
async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) { const i = next++; out[i] = await fn(items[i]); }
  }));
  return out;
}

router.get('/scopus', requireAuth, async (req, res) => {
  const apiKey = process.env.SCOPUS_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'SCOPUS_API_KEY no configurada en el servidor' });

  try {
    const seen = new Set();
    const hits = (await scopusSearchAll(apiKey))
      .filter(e => { const id = e['dc:identifier']; if (!id || seen.has(id)) return false; seen.add(id); return true; })
      .map(e => ({
        uid:     e['dc:identifier'],
        title:   e['dc:title'] || '(sin título)',
        authors: e['dc:creator'] ? `${e['dc:creator']} et al.` : '',
        journal: e['prism:publicationName'] || '',
        year:    e['prism:coverDate'] ? Number(e['prism:coverDate'].slice(0, 4)) : null,
        doi:     e['prism:doi'] || '',
      }));

    // DOIs are case-insensitive, so compare in lower case.
    const dois = hits.map(h => h.doi.toLowerCase()).filter(Boolean);
    const existing = dois.length
      ? new Set((await pool.query(
          "SELECT lower(doi) AS doi FROM publications WHERE doi <> '' AND lower(doi) = ANY($1)", [dois]
        )).rows.map(r => r.doi))
      : new Set();
    hits.forEach(h => { h.already_imported = !!h.doi && existing.has(h.doi.toLowerCase()); });

    // Full author lists only for papers that can still be imported.
    const pending = hits.filter(h => h.doi && !h.already_imported);
    const authors = await mapLimit(pending, 3, h => crossrefAuthors(h.doi));
    pending.forEach((h, i) => { if (authors[i]) h.authors = authors[i]; });

    res.json(hits.sort((a, b) => (b.year || 0) - (a.year || 0)));
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: err.message });
  }
});

// ── IMPORT ────────────────────────────────────────────────────────────────────
router.post('/import', requireAuth, async (req, res) => {
  const { title, authors, journal, year, doi } = req.body;
  if (!title) return res.status(400).json({ error: 'Título requerido' });

  try {
    if (doi) {
      const dup = await pool.query('SELECT id FROM publications WHERE lower(doi) = lower($1)', [doi]);
      if (dup.rows[0]) return res.status(409).json({ error: 'Ya existe una publicación con este DOI', id: dup.rows[0].id });
    }
    const result = await pool.query(
      `INSERT INTO publications (title, authors, journal, year, doi, abstract, status, created_by)
       VALUES ($1,$2,$3,$4,$5,'','published',$6) RETURNING *`,
      [title, authors || '', journal || '', year || null, doi || '', req.user.id]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al importar publicación' });
  }
});

// ── GET ONE ───────────────────────────────────────────────────────────────────
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const pub = await pool.query(
      `SELECT p.*, u.name AS created_by_name
       FROM publications p
       LEFT JOIN users u ON u.id = p.created_by
       WHERE p.id = $1`,
      [req.params.id]
    );
    if (!pub.rows[0]) return res.status(404).json({ error: 'Publicación no encontrada' });

    const datasets = await pool.query(
      `SELECT d.id, d.title, d.equipment, e.id AS experiment_id, e.title AS experiment_title,
              (SELECT COUNT(*) FROM dataset_rows WHERE dataset_id = d.id) AS point_count,
              (SELECT COALESCE(json_agg(json_build_object('compound_index', compound_index, 'name', name, 'cas_number', cas_number) ORDER BY compound_index), '[]'::json)
               FROM dataset_compounds WHERE dataset_id = d.id) AS compounds
       FROM publication_datasets pd
       JOIN datasets d ON d.id = pd.dataset_id
       JOIN experiments e ON e.id = d.experiment_id
       WHERE pd.publication_id = $1
       ORDER BY d.created_at`,
      [req.params.id]
    );

    res.json({ ...pub.rows[0], datasets: datasets.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener publicación' });
  }
});

// ── UPDATE ────────────────────────────────────────────────────────────────────
router.patch('/:id', requireAuth, async (req, res) => {
  const allowed = ['title','authors','journal','year','doi','abstract','status'];
  const fields = Object.keys(req.body).filter(k => allowed.includes(k));
  if (!fields.length) return res.status(400).json({ error: 'Sin campos para actualizar' });

  const sets = fields.map((f, i) => `${f} = $${i + 2}`).join(', ');
  const values = fields.map(f => req.body[f] === '' ? null : req.body[f]);
  try {
    const result = await pool.query(
      `UPDATE publications SET ${sets} WHERE id = $1 RETURNING *`,
      [req.params.id, ...values]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Publicación no encontrada' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al actualizar publicación' });
  }
});

// ── DELETE ────────────────────────────────────────────────────────────────────
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await pool.query('DELETE FROM publications WHERE id = $1', [req.params.id]);
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al eliminar publicación' });
  }
});

// ── DATASET LINKS ─────────────────────────────────────────────────────────────
router.post('/:id/datasets', requireAuth, async (req, res) => {
  const { dataset_id } = req.body;
  if (!dataset_id) return res.status(400).json({ error: 'dataset_id requerido' });
  try {
    await pool.query(
      'INSERT INTO publication_datasets (publication_id, dataset_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
      [req.params.id, dataset_id]
    );
    res.status(201).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al vincular dataset' });
  }
});

router.delete('/:id/datasets/:datasetId', requireAuth, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM publication_datasets WHERE publication_id=$1 AND dataset_id=$2',
      [req.params.id, req.params.datasetId]
    );
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al desvincular dataset' });
  }
});

// ── ALL DATASETS (for link picker) ────────────────────────────────────────────
router.get('/:id/available-datasets', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT d.id, d.title, d.equipment, e.id AS experiment_id, e.title AS experiment_title,
              (SELECT COUNT(*) FROM dataset_rows WHERE dataset_id = d.id) AS point_count,
              (SELECT COALESCE(json_agg(json_build_object('name', name) ORDER BY compound_index), '[]'::json)
               FROM dataset_compounds WHERE dataset_id = d.id) AS compounds
       FROM datasets d
       JOIN experiments e ON e.id = d.experiment_id
       WHERE d.id NOT IN (
         SELECT dataset_id FROM publication_datasets WHERE publication_id = $1
       )
       ORDER BY e.title, d.title`,
      [req.params.id]
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener datasets disponibles' });
  }
});

// ── THERMOML EXPORT ───────────────────────────────────────────────────────────
function esc(s) {
  if (s == null) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function buildThermoML(pub, datasets) {
  const compoundMap = new Map();
  let orgNum = 1;
  for (const ds of datasets) {
    for (const c of ds.compounds || []) {
      const key = c.cas_number || c.name;
      if (key && !compoundMap.has(key)) {
        compoundMap.set(key, { nOrgNum: orgNum++, name: c.name, cas: c.cas_number });
      }
    }
  }

  const L = [];
  L.push('<?xml version="1.0" encoding="UTF-8"?>');
  L.push('<DataReport xmlns="http://www.iupac.org/namespaces/ThermoML"');
  L.push('            xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"');
  L.push('            xsi:schemaLocation="http://www.iupac.org/namespaces/ThermoML http://trc.nist.gov/ThermoML.xsd">');

  L.push('  <Citation>');
  if (pub.title)   L.push(`    <sTitle>${esc(pub.title)}</sTitle>`);
  if (pub.authors) L.push(`    <sAuthor>${esc(pub.authors)}</sAuthor>`);
  if (pub.journal) L.push(`    <sPubName>${esc(pub.journal)}</sPubName>`);
  if (pub.year)    L.push(`    <yrPubYr>${esc(pub.year)}</yrPubYr>`);
  if (pub.doi)     L.push(`    <DOI>${esc(pub.doi)}</DOI>`);
  L.push('  </Citation>');

  for (const [, c] of compoundMap) {
    L.push('  <Compound>');
    L.push('    <RegNum>');
    L.push(`      <nOrgNum>${c.nOrgNum}</nOrgNum>`);
    L.push('    </RegNum>');
    if (c.name) L.push(`    <sCommonName>${esc(c.name)}</sCommonName>`);
    if (c.cas)  L.push(`    <nuCAS>${esc(c.cas)}</nuCAS>`);
    L.push('  </Compound>');
  }

  datasets.forEach((ds, i) => {
    L.push('  <PureOrMixtureData>');
    L.push(`    <nPureOrMixtureDataNumber>${i + 1}</nPureOrMixtureDataNumber>`);

    for (const c of ds.compounds || []) {
      const comp = compoundMap.get(c.cas_number || c.name);
      if (comp) {
        L.push('    <Component>');
        L.push('      <RegNum>');
        L.push(`        <nOrgNum>${comp.nOrgNum}</nOrgNum>`);
        L.push('      </RegNum>');
        L.push('    </Component>');
      }
    }

    const cols = ds.columns || [];
    cols.forEach((col, j) => {
      const propName = col.unit ? `${col.name}, ${col.unit}` : col.name;
      L.push('    <Property>');
      L.push(`      <nPropNumber>${j + 1}</nPropNumber>`);
      L.push('      <Property-MethodID>');
      L.push('        <PropertyGroup>');
      L.push('          <UserDefined>');
      L.push(`            <ePropName>${esc(propName)}</ePropName>`);
      L.push('          </UserDefined>');
      L.push('        </PropertyGroup>');
      L.push('      </Property-MethodID>');
      L.push('      <ePresentation>Direct value, X</ePresentation>');
      L.push('    </Property>');
    });

    for (const row of ds.rows || []) {
      L.push('    <NumValues>');
      cols.forEach((col, j) => {
        const val = row.data?.[col.name];
        if (val != null && val !== '') {
          L.push(`      <nPropNumber>${j + 1}</nPropNumber>`);
          L.push(`      <nPropValue>${esc(val)}</nPropValue>`);
        }
      });
      L.push('    </NumValues>');
    }

    L.push('  </PureOrMixtureData>');
  });

  L.push('</DataReport>');
  return L.join('\n');
}

router.get('/:id/thermoml', requireAuth, async (req, res) => {
  try {
    const pub = await pool.query(
      'SELECT id, title, authors, journal, year, doi FROM publications WHERE id = $1',
      [req.params.id]
    );
    if (!pub.rows[0]) return res.status(404).json({ error: 'Publicación no encontrada' });

    const dsLinks = await pool.query(
      `SELECT d.id, d.title,
              (SELECT COALESCE(json_agg(json_build_object('name', name, 'cas_number', cas_number)
                               ORDER BY compound_index), '[]'::json)
               FROM dataset_compounds WHERE dataset_id = d.id) AS compounds
       FROM publication_datasets pd
       JOIN datasets d ON d.id = pd.dataset_id
       WHERE pd.publication_id = $1
       ORDER BY d.id`,
      [req.params.id]
    );

    const datasets = await Promise.all(dsLinks.rows.map(async ds => {
      const [colRes, rowRes] = await Promise.all([
        pool.query('SELECT name, unit, ordering FROM dataset_columns WHERE dataset_id = $1 ORDER BY ordering', [ds.id]),
        pool.query('SELECT data FROM dataset_rows WHERE dataset_id = $1 ORDER BY ordering', [ds.id]),
      ]);
      return { ...ds, columns: colRes.rows, rows: rowRes.rows };
    }));

    const xml = buildThermoML(pub.rows[0], datasets);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="thermoml-${req.params.id}.xml"`);
    res.send(xml);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al generar ThermoML' });
  }
});

module.exports = router;
