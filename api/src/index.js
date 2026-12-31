require('dotenv').config();
const app = require('./app');
const { startBirthdayChecks } = require('./birthdays');

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API corriendo en puerto ${PORT}`);
  startBirthdayChecks();
});
