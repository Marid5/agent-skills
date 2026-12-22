---
name: fit-check-before-buying
description: Use before an agent buys, orders or recommends a product that has to fit something the user already has (car parts, chargers, filters, printer ink, phone cases, RAM, furniture, clothes), when the user asks "will it fit", "is it compatible", "is this the right one", or before any checkout with such an item in the cart. Lists every property that must match, compares the user's item with the product page and a second source, shows a table with match / mismatch / conflict / not checked, and stops before payment until every critical row is a match or the user accepts the open ones. Not for products that don't depend on anything the user owns.
---

# Fit Check Before Buying

## Overview

An agent checks the properties it already knows about. The one that ruins the order is the one it never thought to ask about.

This skill comes from a real order. My agent bought wiper blades for my car. It matched the length and the attachment. My car is right-hand drive, and the blades were made for left-hand drive. The steering side was in my notes. When I asked "will they fit?" before paying, the agent warned me about the length and didn't mention the steering side.

**Core principle:** find out what has to match for this *type* of product first, and only then look at the product. Anything you didn't check is reported as "not checked", never as "should fit".

## Quick prompt (if you only paste one thing)

> Before you buy this, check that it fits. List every property that must match for this type of product, beyond the size. For each one show what I have, what the product page says, a second source and the links. Mark each row match, mismatch, conflict or not checked. Don't go to checkout until every critical row is a match or I accept the open ones.

## Step 1: Build the list of properties

Do this before you judge a specific product, so that its page doesn't decide what you look for.

1. Name the product type and the thing it has to fit.
2. Go through the questions below. They catch what a size check misses.
3. Add what the sources show: the specification fields of one or two shop catalogs for this type, and the manufacturer's fitment guide. For an expensive item, or one that can't go back, also read why people return it.

| Question | Examples |
|---|---|
| Is there a left and a right, or a front and a rear? | wipers, headlights, car mats, brake pads, door handles |
| Is the user's item a regional version? | steering side, plug type, voltage, keyboard layout, radio bands |
| Does the model have several generations or trims? | same name, different year, engine or chassis |
| How does it attach or connect? | hook type, thread, connector, socket |
| Is there a rating it has to reach or stay under? | watts, volts, amps, load, oil specification |
| Is it locked to a brand, an account or firmware? | ink chips, smart home hubs, carrier-locked phones |
| Does it need another part to work? | adapter, bracket, cable |
| Is the user's exact model and version on the maker's or shop's fitment list? | car parts, ink, batteries, cases |

Split a property that has two parts. "Hook" and "hook size 9x3" are two rows, because a page often confirms only one of them. Leave out a property that clearly has no effect on this type of product.

Mark each property **critical** (the item is useless or unsafe if it's wrong) or **minor**.

## Step 2: Collect what the user has

- Read the user's notes, past orders and the exact model, year and version. Look for anything unusual about their item, such as an import, a modification or a rare trim. Every unusual fact becomes a row in the table.
- If a critical property is missing, ask the user, or tell them where to read it: the label, the manual, the old part. Ask everything in one message.
- If you can't choose a product without the answer (no laptop model, for example), stop here and ask. If you can, go on with the check and put the question at the end.
- Don't fill a gap with a typical value. "Most cars of this model have…" is a guess about someone else's car.

## Step 3: Check the product

For each property:

1. Read it on the product page for the exact part number.
2. Confirm every critical property in a second source. The manufacturer's catalog is best. If you can't read it, use the original part number: find which one the user's item needs, and check that the product replaces that number. Shops often copy one description, so identical wording in two shops counts as one source.
3. Save the link and the words you relied on. A search result excerpt is a lead: open the page before you rely on it.
4. If the user named only a type of product, pick the exact variant for their country and version here. The same product often has a different part number for each region.
5. Stop at the first critical mismatch. The other rows don't matter for that product.

Rules:

- **A fitment list is evidence only for the version it names.** "Fits Model X 2019+" may mean the version sold in another country. If the user's version isn't on the list, write "not checked": absence isn't proof either way.
- **Don't decode part numbers.** A digit that looks like a size may be a catalog number. Look the code up.
- **If the sources disagree, write "conflict"** and show both. You may say which way the evidence leans and why, but the row stays open until the manufacturer or the seller settles it. Sources that describe different versions aren't in conflict: find out which version the user has.
- **A missing field is "not checked".** It isn't a match.

## Step 4: Show the result

| Property | Critical? | What you have | What the product says | Second source | Result |
|---|---|---|---|---|---|
| Length | yes | 650 + 400 mm | 650 + 400 mm ([link]) | same ([link]) | ✅ match |
| Attachment | yes | hook | hook ([link]) | same ([link]) | ✅ match |
| Steering side | yes | right-hand drive | left-hand drive ([link]) | same ([link]) | ❌ mismatch |

Results: ✅ match, ❌ mismatch, ⚠️ conflict, ❔ not checked. For ❔, say what is missing: "the page doesn't say", "one source only" or "I need this from you". A critical property with one source stays ❔.

Make one table per product. If you compare several, start with one line per product and its verdict.

Under the table, write:

- **Verdict**, one of three:
  - **Fits:** every critical row is a match.
  - **Doesn't fit:** at least one critical row is a mismatch.
  - **Not confirmed:** no mismatch, and at least one critical row is a conflict or not checked.
- **What would settle the open rows:** measure the old part, ask the seller, check the VIN with a dealer. If one answer decides it, say so: "fits if the code on the plate starts with DM".
- **Delivery** to the user's country, if a seller is known.
- **Return terms** for this item and this seller: how many days, who pays for the return, and whether it can go back after opening or a test fit. If you can't find them, write "not checked".

When the user asks "will it fit?", answer with the verdict and the open rows. Don't answer with the one risk you happen to remember.

## Step 5: The gate before payment

| Verdict | What to do |
|---|---|
| Fits | Continue to checkout. The user still approves the payment |
| Doesn't fit | Stop. Take it out of the cart and offer to look for one that fits, and run this check on it from step 3 |
| Not confirmed | Stop and ask. Go on only if the user accepts each open row by name |

- "Buy it", said before the check, doesn't accept open rows that the user hasn't seen.
- If the shop swaps the item, the seller or the part number after the check, check again.
- For anything where a wrong part can hurt someone (brakes, tires, gas, mains power, medical devices), don't offer to go on with an open critical row. Send the user to a specialist or the manufacturer.

## After delivery

Compare the part number on the box with the one you checked before anything is opened or installed. If it doesn't fit, write the property you missed into the user's notes, next to the item it belongs to, so the next order starts with it.

## Common mistakes

| Assumption | Reality |
|---|---|
| "The size matches, so it fits" | Size is the property everyone checks. Side, version and connector cause the surprises |
| "The shop's filter says it fits my model" | The filter may not know about your regional version |
| "It probably doesn't come in left and right" | One search answers that. Search first, then answer |
| "The user approved the payment, so they approved the fit" | They approved what you showed them. Show the open rows |
| "I warned the user about one risk" | One honest warning hides the risks you didn't check. Show the whole table |
| "Returns are free, so let's try" | A return still costs the user time, and some items can't go back once opened |
