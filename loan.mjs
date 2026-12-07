export function estimate(loan) {
  const {price, down, rate, months, upfront, finance, annual, coverage,
    tax, insurance, hoa, closing, credits, extra} = loan;
  const base = price * (1 - down / 100);
  const fee = base * upfront / 100;
  const principal = base + (finance ? fee : 0);
  const monthlyRate = rate / 1200;
  const payment = monthlyRate
    ? principal * monthlyRate / -Math.expm1(-months * Math.log1p(monthlyRate))
    : principal / months;
  const housing = (tax + insurance) / 12 + hoa;
  const schedule = [];
  let balance = principal;
  for (let month = 1; month <= months && balance > 0.005; month++) {
    const interest = balance * monthlyRate;
    const mortgageInsurance = month <= coverage
      ? (loan.program === 'Conventional'
        ? (down < 20 && balance > price * 0.78 ? base : 0)
        : balance) * annual / 1200
      : 0;
    const paid = month === months ? balance : Math.min(balance, payment - interest + extra);
    balance -= paid;
    schedule.push({month, principal: paid, interest, mortgageInsurance, balance});
  }
  const sum = key => schedule.reduce((total, row) => total + row[key], 0);
  return {
    principal, payment, housing, schedule,
    monthly: payment + (schedule[0]?.mortgageInsurance ?? 0) + housing,
    cash: price - base + closing + (finance ? 0 : fee) - credits,
    interest: sum('interest'), mortgageInsurance: sum('mortgageInsurance'),
    fee
  };
}

export function affordability(loan, income, debts, dti, savings) {
  const budget = Math.max(0, income * dti / 100 - debts);
  const fits = price => {
    const result = estimate({...loan, price, extra: 0});
    return result.monthly <= budget && result.cash <= savings;
  };
  const cap = 100000000;
  if (fits(cap)) return {budget, price: cap, capped: true};
  let lower = 0;
  let upper = cap;
  while (upper - lower > 1) {
    const middle = Math.floor((lower + upper) / 2);
    if (fits(middle)) lower = middle;
    else upper = middle;
  }
  return {budget, price: lower, capped: false};
}

export function constructionInterest(draws, rate) {
  let balance = 0;
  return draws.map(draw => {
    balance += draw;
    return balance * rate / 1200;
  });
}
