# Home Loan Workbench

Compare fixed-rate home financing scenarios in USD. The site runs entirely in the browser, with no dependencies or data uploads.

## Run and test

- Run `python -m http.server 8000` from the repository root and open `http://localhost:8000`.
- Run `node --test loan.test.mjs` with Node.js 20 or later.

## Calculation assumptions

- Payment includes principal, interest, initial mortgage insurance, property taxes, homeowners insurance and HOA dues. Extra principal reduces the modeled payoff time and interest.
- Cash to close includes down payment, entered closing costs and prepaids, and any upfront fee paid in cash, less entered credits. Use actual cost and credit estimates from your lender.
- Program presets are illustrative. Enter your quoted rate, upfront fee, annual insurance percentage and number of covered months. The model applies FHA and USDA annual fees to the declining balance as a monthly approximation. Conventional PMI uses the original base loan and stops at the modeled 78% balance threshold when starting with less than 20% down. Actual coverage may follow a scheduled balance or lender-specific rules. [CFPB PMI cancellation guidance](https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/)
- Affordability applies the entered DTI target and savings to the initial payment and closing estimate, with flat taxes, insurance, HOA and closing costs. It does not evaluate underwriting, VA entitlement or residual income, USDA eligibility, local exemptions, or program limits.
- Land uses fixed-rate amortization. Construction uses the same permanent-loan model plus optional interest-only draw costs based on cumulative draws and full months. Verify draw timing, fees and permanent financing with your lender. Balloon and adjustable-rate loans are outside the model.

## Publish with GitHub Pages

1. Merge the feature pull request into `main`.
2. Open **Settings → Pages** and select **Deploy from a branch**.
3. Select `main` and `/(root)`, then save.
4. Check the Pages deployment in **Actions** and open the URL displayed in Pages settings. The expected project URL is [Home Loan Workbench](https://mikeyland1981.github.io/home_loan/).

[GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
