import {estimate, affordability, constructionInterest} from './loan.mjs';

const programs = {
  Conventional: [5, 0, 0.5, 360],
  FHA: [3.5, 1.75, 0.55, 360],
  VA: [0, 2.15, 0, 0],
  USDA: [0, 1, 0.35, 360],
  Land: [25, 0, 0, 0],
  Construction: [20, 0, 0, 0]
};
const budgetFields = [
  ['income', 'Gross monthly income ($)', 8500],
  ['debts', 'Other monthly debt ($)', 650],
  ['dti', 'Target total DTI (%)', 36, 100],
  ['savings', 'Cash available ($)', 30000]
];
const loanFields = [
  ['price', 'Price or total project cost ($)', 350000],
  ['down', 'Down payment (%)', 5, 100],
  ['rate', 'Annual interest rate (%)', 6.5, 100],
  ['months', 'Loan term (months)', 360, 600, 1, 1],
  ['tax', 'Annual property tax ($)', 3600],
  ['insurance', 'Annual homeowners insurance ($)', 1800],
  ['hoa', 'Monthly HOA dues ($)', 0],
  ['closing', 'Closing costs and prepaids ($)', 8000],
  ['credits', 'Lender and seller credits ($)', 0],
  ['upfront', 'Upfront program fee (%)', 0, 100],
  ['annual', 'Annual PMI, MIP or guarantee fee (%)', 0.5, 100],
  ['coverage', 'Mortgage insurance duration (months)', 360, 600, 1],
  ['extra', 'Extra principal each month ($)', 0]
];
const money = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});
const dollars = amount => money.format(amount);
const field = ([key, label, value, max = 100000000, step = 0.01, min = 0]) =>
  `<label>${label}<input name="${key}" type="number" value="${value}" min="${min}" max="${max}" step="${step}" required></label>`;
const values = parent => Object.fromEntries([...parent.querySelectorAll('input[type=number]')]
  .map(input => [input.name, input.valueAsNumber]));
const form = document.querySelector('#calculator');
document.querySelector('#budget').innerHTML = budgetFields.map(field).join('');
document.querySelector('#scenarios').innerHTML = ['A', 'B'].map(letter => `
  <fieldset class="scenario">
    <legend>Scenario ${letter}</legend>
    <div class="fields">
      <label>Loan program<select name="program">${Object.keys(programs).map(program =>
        `<option>${program}</option>`).join('')}</select></label>
      <label>Finance upfront program fee<input type="checkbox" name="finance" checked></label>
      ${loanFields.map(field).join('')}
    </div>
    <p>Program values are editable examples. Confirm fees and mortgage insurance duration with your lender.</p>
    <details class="draws" hidden>
      <summary>Optional construction draw estimate</summary>
      <label>New draw dollars by month, separated by commas
        <input name="draws" placeholder="50000, 25000, 0, 25000" pattern=" *[0-9]+(\\.[0-9]{1,2})? *(, *[0-9]+(\\.[0-9]{1,2})? *)*" maxlength="600">
      </label>
      <p>Draws accrue interest for a full month at the entered rate. The permanent mortgage and cash to close are estimated separately.</p>
    </details>
  </fieldset>`).join('');

const scenarios = [...document.querySelectorAll('.scenario')];
function applyProgram(scenario) {
  const select = scenario.querySelector('select');
  const [down, upfront, annual, coverage] = programs[select.value];
  for (const [key, value] of Object.entries({down, upfront, annual, coverage})) {
    scenario.querySelector(`[name=${key}]`).value = value;
  }
  const isConstruction = select.value === 'Construction';
  scenario.querySelector('.draws').hidden = !isConstruction;
  scenario.querySelector('[name=draws]').disabled = !isConstruction;
}
scenarios[1].querySelector('select').value = 'FHA';
for (const scenario of scenarios) {
  applyProgram(scenario);
  scenario.querySelector('select').addEventListener('change', () => applyProgram(scenario));
}

const row = (label, cells) => `<tr><th scope="row">${label}</th>${cells.map(cell => `<td>${cell}</td>`).join('')}</tr>`;
function calculate() {
  const {income, debts, dti, savings} = values(document.querySelector('#budget'));
  const results = scenarios.map(scenario => {
    const loan = {...values(scenario), program: scenario.querySelector('select').value,
      finance: scenario.querySelector('[name=finance]').checked};
    const draws = scenario.querySelector('[name=draws]').value.trim();
    const build = loan.program === 'Construction' && draws
      ? constructionInterest(draws.split(',').map(Number), loan.rate) : [];
    const baseline = estimate({...loan, extra: 0});
    return {...estimate(loan), baseline, loan, build,
      affordable: affordability(loan, income, debts, dti, savings)};
  });
  const rows = [
    ['Starting monthly housing payment', result => dollars(result.monthly)],
    ['Monthly outlay with extra principal', result => dollars(result.monthly + (result.schedule.length ? result.loan.extra : 0))],
    ['Monthly principal and interest', result => dollars(result.payment)],
    ['Initial monthly mortgage insurance', result => dollars(result.schedule[0]?.mortgageInsurance ?? 0)],
    ['Monthly tax, insurance and HOA', result => dollars(result.housing)],
    ['Down payment', result => dollars(result.loan.price * result.loan.down / 100)],
    ['Upfront program fee', result => dollars(result.fee)],
    ['Starting loan balance', result => dollars(result.principal)],
    ['Estimated cash to close', result => dollars(result.cash)],
    ['Starting total DTI', result => income ? `${((result.monthly + debts) / income * 100).toFixed(1)}%` : '—'],
    ['Monthly housing budget', result => dollars(result.affordable.budget)],
    ['Estimated affordable price', result => result.affordable.price
      ? dollars(result.affordable.price) + (result.affordable.capped ? '+' : '') : 'No positive price fits'],
    ['Payoff (months)', result => result.schedule.length],
    ['Total loan interest', result => dollars(result.interest)],
    ['Interest saved with extra principal', result => dollars(result.baseline.interest - result.interest)],
    ['Total mortgage insurance', result => dollars(result.mortgageInsurance)],
    ['Construction draw interest', result => result.build.length
      ? dollars(result.build.reduce((total, payment) => total + payment, 0)) : '—']
  ];
  document.querySelector('#results').innerHTML = `
    <table><thead><tr><th scope="col">Estimate</th>${results.map((result, index) =>
      `<th scope="col">${index ? 'B' : 'A'} · ${result.loan.program}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([label, format]) => row(label, results.map(format))).join('')}</tbody></table>
    <p>Affordability holds taxes, insurance, and closing costs fixed as price changes. Optional extra principal and construction-phase interest are outside the budget estimate.</p>
    ${results.map((result, index) => `<details><summary>Scenario ${index ? 'B' : 'A'} amortization</summary>
      ${result.schedule.length ? `<table><thead><tr>${['Month', 'Principal', 'Interest', 'Mortgage insurance', 'Balance']
        .map(label => `<th scope="col">${label}</th>`).join('')}</tr></thead>
      <tbody>${result.schedule.map(entry => row(entry.month,
        [entry.principal, entry.interest, entry.mortgageInsurance, entry.balance].map(dollars))).join('')}</tbody></table>`
        : '<p>No loan balance to amortize.</p>'}</details>`).join('')}`;
}
form.addEventListener('submit', event => {
  event.preventDefault();
  calculate();
  document.querySelector('#status').textContent = 'Comparison updated.';
  document.querySelector('#results').focus();
});
calculate();
