import {test} from 'node:test';
import assert from 'node:assert/strict';
import {estimate, affordability, constructionInterest} from './loan.mjs';

const loan = {program: 'Conventional', price: 300000, down: 20, rate: 6,
  months: 360, upfront: 0, finance: true, annual: 0, coverage: 360,
  tax: 3600, insurance: 1200, hoa: 50, closing: 6000, credits: 1000, extra: 0};
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.01,
  `Expected ${actual} to be close to ${expected}`);

test('fixed payment, escrow, cash to close and full payoff', () => {
  const result = estimate(loan);
  close(result.payment, 1438.92);
  close(result.monthly, 1888.92);
  close(result.cash, 65000);
  assert.equal(result.schedule.length, 360);
  assert.equal(result.schedule.at(-1).balance, 0);
});
test('zero interest with extra principal and an all-cash purchase', () => {
  const result = estimate({...loan, rate: 0, months: 240, extra: 1000});
  assert.equal(result.schedule.length, 120);
  assert.equal(result.interest, 0);
  assert.equal(estimate({...loan, down: 100}).schedule.length, 0);
});
test('program fee financing shifts the fee between principal and cash', () => {
  const va = {...loan, program: 'VA', down: 0, upfront: 2.15};
  close(estimate(va).principal, 306450);
  close(estimate({...va, finance: false}).cash, 11450);
});
test('conventional PMI cutoff and FHA coverage limit', () => {
  assert.equal(estimate({...loan, annual: 1}).mortgageInsurance, 0);
  const conventional = estimate({...loan, down: 5, annual: 1, rate: 0});
  close(conventional.schedule[0].mortgageInsurance, 237.5);
  close(conventional.schedule[65].mortgageInsurance, 0);
  const fha = estimate({...loan, program: 'FHA', annual: 0.55, coverage: 132});
  assert.ok(fha.schedule[131].mortgageInsurance > 0);
  assert.equal(fha.schedule[132].mortgageInsurance, 0);
});
test('affordability is limited by both payment and savings', () => {
  assert.equal(affordability(loan, 9000, 500, 40, 65000).price, 300000);
  const {budget, price} = affordability(loan, 5000, 500, 36, 100000);
  assert.ok(estimate({...loan, price}).monthly <= budget);
  assert.ok(estimate({...loan, price: price + 1}).monthly > budget);
  assert.equal(affordability(loan, 0, 0, 36, 100000).price, 0);
});
test('construction interest uses cumulative draws', () => {
  assert.deepEqual(constructionInterest([50000, 25000, 0, 25000], 6), [250, 375, 375, 500]);
});
