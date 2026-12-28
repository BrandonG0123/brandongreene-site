---
title: "Paper trading: two written rules, no real money"
summary: A one-month test of two simple trading rules with pretend money, compared each day with just buying and holding SPY. It runs from 26 December 2026 to 25 January 2027, and there are no results yet.
status: in-progress
areas: [software]
started: 2026-12-17
updated: 2026-12-25
featured: false
collaboration: solo
role: I chose the kinds of market, the starting balance of pretend money, the length and a daily report. AI wrote the code and picked the two rules.
aiAssisted: "AI tools wrote the code and picked the two trading rules. Codex, OpenAI's coding tool, wrote the price connections, the trading engine and the daily command. Claude worked on the first simulator and wrote the daily report. Gemini wrote up the rules and their sources."
links: []
---

## The problem

Can a simple trading rule, written down in advance, end a month up after costs? And how does it compare with buying SPY, a fund that follows the S&P 500, and leaving it alone?

It's easy to get a flattering answer by accident. A test can use a price it couldn't have known yet, leave out the costs, or keep changing the numbers until old prices look good. This one was set up to block those before the first day.

**It uses paper money only, and the one-month test is on.** It runs from 26 December 2026 to 25 January 2027. There are no results yet, and nothing here is advice.

## What's built

**My part.** I chose the setup: a mix of stocks, funds and crypto, $10,000 of pretend money for each rule, one month, and a report every day. Trades can be held overnight. I asked for the risk limits to come from research, and I said the month should end in profit.

I didn't name a trading style, so AI picked two textbook rules. It also picked SPY as the comparison.

**Two accounts, one rule each.** Both start with their own $10,000 of paper money.

- **Trend** owns a market while its daily close is above its average over the last 200 daily closes. It sells after a close below that average or below the stop.
- **Pullback** waits for a sharp dip in a market that is still above its 200-day average. The dip is measured with a 2-day RSI, a short-term score of gains against losses, closing below 10. It sells after a close above the 5-day average or below the stop.

**SPY has its own account.** It's there for comparison, so it only buys SPY and holds it. It buys at the first stock-market open of the month: Monday 28 December, 9:30 am New York time.

**Seven markets.** Five US funds (SPY, QQQ, IWM, GLD and TLT), plus Bitcoin and Ethereum. The accounts only buy and sell what they own: no borrowing and no betting on a fall.

**It runs by itself every evening.** On my computer, it loads the finished daily prices, applies the rules, records any paper trades and writes a short report in plain text. The report gives each account's value, what was bought or sold and why, and SPY's result when its prices are real.

The first nightly run was on 25 December, the evening before day 1. The US stock market was closed that day, and nothing was traded.

Running it twice changes nothing. If a day is missed, the next run catches up in order.

## How it works

**It has no way to place a real order.** The accounts are only records in a file on my computer. A test reads all the code that runs and fails if an order command turns up in it.

**Prices come from two places.** The five funds use Tiingo's daily data. Bitcoin and Ethereum use Kraken's public data, which needs no account.

**No looking ahead.** A rule sees only finished days. When a day's close gives a signal, the paper trade happens at the next opening price, never at the price that gave the signal.

**Limits on losses.** These were fixed before the first day:

- Each trade is sized to lose 1% of the account if it's sold at its stop. No position is more than 20% of the account when it's bought.
- After a day down 2% or more, the account buys nothing at the next open.
- Once an account is down 6% from its $10,000, it buys nothing for the rest of the month.

Stops are checked once a day, at the close, and the sale happens at the next open. A jump overnight can lose more than the 1%.

**Costs are charged.** Every paper trade pays a commission modelled on Interactive Brokers' published rates. It also gets a slightly worse price than the market's: 0.05% worse for funds and 0.10% for crypto.

**Dividends and splits are counted.** That goes for every fund the accounts own, and for SPY's account too.

**The rules and the program are locked.** That happened when the month started. Changing either means starting a new, separately numbered test, and the old one is kept. The numbers were chosen before any price from the test month was seen, and no search was run for the best ones.

**The final answer has a fixed form.** It was set before the start. The two rule accounts are counted together, and two questions each get yes, no or can't say:

- Did they make money?
- Did they do better than holding SPY?

**Missing prices stay missing.** If a price source is down, the report says so and its markets aren't traded that day. Something already owned keeps its last real price, marked as old.

## Results and evidence

**There are no trading results yet.** The month ends on 25 January 2027. What has been checked is the machinery:

- **Tests.** All 242 of the project's tests passed on 25 December 2026, using made-up prices. They cover looking ahead, running a day twice, missed days, a crash partway through, the loss limits, costs and a missing price source.
- **An example to check by hand.** A five-day run on made-up prices comes with the sums written out, so each balance can be checked with a calculator.

A finished month won't prove much either. It holds about 20 stock market days and 30 crypto days, and luck can easily decide a stretch that short. Every daily report ends by saying so.

<section class="failure-section">

## What failed, and what's still open

**The Interactive Brokers connection didn't work.** I planned to get fund prices from Interactive Brokers, through a paper account there. An early version of the link treated a harmless warning about a fund as a failure. That was fixed, but the connection still never worked for me, so I switched to Tiingo before the month started. Interactive Brokers isn't used for this test.

**The first study was set aside.** An earlier version was planned around US sector funds and price files from past years. It isn't used for this test, and the project holds no real prices or results for it. The new test uses a month that hadn't happened yet when the rules were written, so they can't have been tuned to it.

**The SPY comparison could mislead.** If SPY's prices started later than the accounts did, the first version of the report could still say it covered "the same days" as the accounts. It now checks both ends and names SPY's own dates when they differ.

**The rules aren't exact copies of their sources.** The trend rule is based on a 2007 paper by Mebane Faber, who checked once a month and used no stop, to avoid being shaken out by daily swings. This version checks every day and adds a stop.

The pullback rule comes from a 2008 book by Larry Connors and Cesar Alvarez. They tested it without a stop and noted that stops had lowered past returns. This version adds one to limit a bad loss.

**The commission rates still need checking.** They are modelled on published rates, and I haven't confirmed that they match the current ones.

</section>
