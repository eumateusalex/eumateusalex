// Troca o número de contribuições e a altura das barras nos dois terminais. O resto do desenho não muda.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const RAIZ = new URL('../', import.meta.url);
const consulta = '{user(login:"eumateusalex"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount}}}}}}';
const bruto = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : execFileSync('gh', ['api', 'graphql', '-f', `query=${consulta}`], { encoding: 'utf8' });
const cal = JSON.parse(bruto).data.user.contributionsCollection.contributionCalendar;
const semanas = cal.weeks.slice(-26).map((s) => s.contributionDays.reduce((t, d) => t + d.contributionCount, 0));
if (semanas.length !== 26 || !(cal.totalContributions > 0)) throw new Error('calendário incompleto: nada foi trocado');
const max = Math.max(1, ...semanas);
const total = String(cal.totalContributions).replace(/\B(?=(\d{3})+$)/g, '.');

for (const nome of ['terminal.svg', 'terminal-celular.svg']) {
  const arquivo = new URL(nome, RAIZ);
  let svg = readFileSync(arquivo, 'utf8');
  const trocar = (padrao, por) => {
    if (!padrao.test(svg)) throw new Error(`${nome}: não achei ${padrao}`);
    svg = svg.replace(padrao, por);
  };
  trocar(/(<text id="total"[^>]*>)[^<]*/, (_, a) => `${a}${total} contribuições`);
  semanas.forEach((v, i) => {
    const h = 4 + 70 * Math.sqrt(v / max);
    const cor = v > max * 0.5 ? '#fff' : v > max * 0.12 ? '#86868b' : '#48484a';
    trocar(new RegExp(`(<rect id="b${i}" class="\\w+" style="transform-origin:0 (\\d+)px" x="[\\d.]+" )y="[\\d.]+"( width="[\\d.]+" )height="[\\d.]+" fill="#\\w+"`),
      (_, a, base, b) => `${a}y="${(base - h).toFixed(1)}"${b}height="${h.toFixed(1)}" fill="${cor}"`);
  });
  writeFileSync(arquivo, svg);
}
console.log(`${total} contribuições`);
