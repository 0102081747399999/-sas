const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

const lines = html.split('\n');
lines.forEach((line, i) => {
  if (line.includes('data-theme') || line.includes('THEME_KEY') || line.includes('applyTheme') || line.includes('openThemeModal') || line.includes('currentTheme')) {
    console.log(`L${i + 1}: ${line.trim()}`);
  }
});
