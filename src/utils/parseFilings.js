/**
 * Safe parser for ISO (YYYY-MM-DD) and DD/MM/YYYY dates.
 * Returns { iso, dateObj, format } or null.
 */
export function parseFilingDate(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'ISO' };
    }
  }

  // DD/MM/YYYY
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const [, d, m, y] = dmyMatch;
    const dateObj = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
    if (
      dateObj.getUTCFullYear() === Number(y) &&
      dateObj.getUTCMonth() === Number(m) - 1 &&
      dateObj.getUTCDate() === Number(d)
    ) {
      return { iso: `${y}-${m}-${d}`, dateObj, format: 'DMY' };
    }
  }

  return null;
}

export function formatIndianDate(iso) {
  if (!iso) return 'Unknown date';
  const parsed = parseFilingDate(iso);
  if (!parsed) return iso;
  return parsed.dateObj.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Derive Indian financial year (Apr–Mar) from parsed date */
export function deriveFYFromDate(dateObj) {
  if (!dateObj) return null;
  const year = dateObj.getUTCFullYear();
  const month = dateObj.getUTCMonth() + 1; // 1–12
  const startYear = month >= 4 ? year : year - 1;
  const endShort = String((startYear + 1) % 100).padStart(2, '0');
  return `${startYear}-${endShort}`;
}

export function formatFYLabel(fy) {
  if (!fy) return 'Unassigned';
  return `FY ${fy.replace('-', '–')}`;
}

/** Convert any reported unit to INR Lakhs internally */
export function toLakhs(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return null;
  const u = String(unit || 'rupees').toLowerCase().trim();
  if (u === 'crores' || u === 'crore' || u === 'cr') return value * 100;
  if (u === 'lakhs' || u === 'lakh' || u === 'l') return value;
  return value / 100000;
}

/** Convert INR Lakhs into chosen display unit ('lakhs' | 'crores') */
export function fromLakhs(lakhsVal, displayUnit) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return null;
  return displayUnit === 'crores' ? lakhsVal / 100 : lakhsVal;
}

export function formatINR(lakhsVal, displayUnit = 'lakhs', decimals = 2) {
  if (lakhsVal === null || lakhsVal === undefined || Number.isNaN(lakhsVal)) return '—';
  const val = fromLakhs(lakhsVal, displayUnit);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
  const suffix = displayUnit === 'crores' ? 'Cr' : 'L';
  return `₹${formatted} ${suffix}`;
}

export function formatExactINR(rupees) {
  if (typeof rupees !== 'number' || Number.isNaN(rupees)) return '—';
  return `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(rupees)}`;
}

/** Format raw Accounts values with Indian commas based on their original unit */
export function formatRawAmount(value, unit) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  const u = String(unit || 'rupees').toLowerCase().trim();
  const absFormatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: u === 'rupees' ? 0 : 2,
  }).format(Math.abs(value));
  const sign = value < 0 ? '-' : '';
  if (u === 'rupees' || u === 'inr') return `${sign}₹${absFormatted}`;
  return `${sign}₹${absFormatted} ${unit}`;
}

function fyStartYear(fy) {
  const m = /^(\d{4})-/.exec(String(fy || ''));
  return m ? Number(m[1]) : 9999;
}

function generateFYRange(startFY, endFY) {
  const s = fyStartYear(startFY);
  const e = fyStartYear(endFY);
  if (s === 9999 || e === 9999 || e < s || e - s > 50) return [];
  const result = [];
  for (let y = s; y <= e; y++) {
    result.push(`${y}-${String((y + 1) % 100).padStart(2, '0')}`);
  }
  return result;
}

/**
 * Validates raw uploaded/pasted JSON and returns { ok, error, data }.
 */
export function validateAndAnalyze(rawInput) {
  if (!rawInput || (typeof rawInput === 'object' && Object.keys(rawInput).length === 0)) {
    return { ok: false, error: 'The JSON input is empty. Paste or upload a valid company filings JSON.' };
  }

  if (typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    return { ok: false, error: 'Expected a JSON object with "company" and "filings" array at the top level.' };
  }

  if (!Array.isArray(rawInput.filings)) {
    return { ok: false, error: 'Missing or invalid "filings" array. Expected { "company": "...", "filings": [...] }.' };
  }

  if (rawInput.filings.length === 0) {
    return { ok: false, error: 'The "filings" array is empty—there are no records to visualize.' };
  }

  const companyName = typeof rawInput.company === 'string' && rawInput.company.trim()
    ? rawInput.company.trim()
    : 'Unnamed Company';
  const disclaimerNote = typeof rawInput.note === 'string' ? rawInput.note.trim() : null;

  const rawIssues = [];
  const parsedRecords = [];
  const seenKeys = new Map();
  let duplicateCount = 0;

  // 1. Parse, normalize dates, and collapse exact duplicates
  rawInput.filings.forEach((rec, index) => {
    if (!rec || typeof rec !== 'object') {
      rawIssues.push({
        severity: 'warning',
        category: 'Invalid Record',
        ids: `Row #${index + 1}`,
        summary: 'Skipped a non-object entry inside the filings array.',
        handling: 'Excluded from timeline and charts so rendering does not crash.',
      });
      return;
    }

    const parsedDate = parseFilingDate(rec.filed);
    const iso = parsedDate?.iso || null;
    const isDMY = parsedDate?.format === 'DMY';

    if (isDMY) {
      rawIssues.push({
        severity: 'warning',
        category: 'Date Format',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Uses DD/MM/YYYY ("${rec.filed}") instead of standard ISO YYYY-MM-DD.`,
        handling: 'Parsed with an explicit DD/MM/YYYY fallback; original string preserved in raw view.',
      });
    } else if (!parsedDate && rec.filed) {
      rawIssues.push({
        severity: 'critical',
        category: 'Invalid Date',
        ids: rec.id || `Row #${index + 1}`,
        summary: `Unparseable filing date "${rec.filed}".`,
        handling: 'Placed at end of timeline with raw date retained.',
      });
    }

    const dedupeKey = [
      rec.id,
      rec.form,
      iso,
      rec.financial_year ?? '',
      rec.revenue ?? '',
      rec.profit ?? '',
      rec.shareholders ?? '',
      rec.amount_inr ?? '',
      rec.raised_inr ?? '',
      rec.name ?? '',
    ].join('|');

    if (seenKeys.has(dedupeKey)) {
      duplicateCount += 1;
      const existing = seenKeys.get(dedupeKey);
      existing.duplicateCollapsed = true;
      existing.duplicateRawDates.push(rec.filed);
      rawIssues.push({
        severity: 'warning',
        category: 'Duplicate Filing',
        ids: rec.id || 'N/A',
        summary: `Appears multiple times with identical ${rec.form} figures (raw dates: "${existing.raw.filed}" and "${rec.filed}").`,
        handling: 'Collapsed to one active record to prevent double-counting revenue/profit.',
      });
      return;
    }

    const derivedFY = rec.financial_year || deriveFYFromDate(parsedDate?.dateObj);
    const entry = {
      uid: `${rec.id || 'row'}-${index}`,
      id: rec.id || `ROW-${index + 1}`,
      form: rec.form || 'Unknown Form',
      rawDate: rec.filed || null,
      isoDate: iso,
      dateObj: parsedDate?.dateObj || null,
      dateFormat: parsedDate?.format || 'INVALID',
      officialFY: rec.financial_year || null,
      fy: derivedFY,
      fyDerived: !rec.financial_year && Boolean(derivedFY),
      duplicateCollapsed: false,
      duplicateRawDates: rec.filed ? [rec.filed] : [],
      raw: rec,
      badges: [],
    };

    if (entry.fyDerived) {
      entry.badges.push({ label: 'Derived FY', tone: 'neutral' });
    }
    if (isDMY) {
      entry.badges.push({ label: 'DD/MM/YYYY normalized', tone: 'amber' });
    }

    seenKeys.set(dedupeKey, entry);
    parsedRecords.push(entry);
  });

  // Check if raw array was out of chronological order
  let outOfOrder = false;
  for (let i = 1; i < parsedRecords.length; i++) {
    const prev = parsedRecords[i - 1].isoDate;
    const curr = parsedRecords[i].isoDate;
    if (prev && curr && curr < prev) {
      outOfOrder = true;
      break;
    }
  }
  if (outOfOrder) {
    rawIssues.push({
      severity: 'info',
      category: 'Unsorted Input',
      ids: 'filings[]',
      summary: 'Raw filings array is not sorted chronologically by filing date.',
      handling: 'Re-sorted chronologically by parsed filing date with ID as tie-breaker.',
    });
  }

  // Add duplicate badge to collapsed entries
  parsedRecords.forEach((r) => {
    if (r.duplicateCollapsed) {
      r.badges.push({ label: 'Duplicate collapsed', tone: 'amber' });
    }
  });

  // Sort chronologically
  parsedRecords.sort((a, b) => {
    if (a.isoDate && b.isoDate && a.isoDate !== b.isoDate) {
      return a.isoDate.localeCompare(b.isoDate);
    }
    if (a.isoDate && !b.isoDate) return -1;
    if (!a.isoDate && b.isoDate) return 1;
    return String(a.id).localeCompare(String(b.id));
  });

  // 2. Group Accounts by FY & handle Revised filings + Late filings (excluding Revised)
  const accountsByFY = new Map();
  const unitsSeen = new Set();

  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'accounts')
    .forEach((r) => {
      if (r.raw.unit) unitsSeen.add(String(r.raw.unit).toLowerCase());
      const fy = r.fy;
      if (!fy) return;
      if (!accountsByFY.has(fy)) accountsByFY.set(fy, []);
      accountsByFY.get(fy).push(r);

      // Flag overdue ORIGINAL filings only (Revised filings are amendments, not late originals)
      const isRevisedNote = /revised/i.test(String(r.raw.note || ''));
      if (r.dateObj && !isRevisedNote) {
        const endYear = fyStartYear(fy) + 1;
        const standardCutoff = new Date(Date.UTC(endYear, 10, 30)); // Nov 30
        if (r.dateObj > standardCutoff) {
          r.isLate = true;
          r.badges.push({ label: 'Late filing', tone: 'amber' });
          rawIssues.push({
            severity: 'info',
            category: 'Late Filing',
            ids: r.id,
            summary: `${formatFYLabel(fy)} Accounts filed on ${formatIndianDate(r.isoDate)} (past typical late-October pattern).`,
            handling: 'Flagged with an inline "Late filing" badge on the timeline.',
          });
        }
      }
    });

  if (unitsSeen.size > 1) {
    rawIssues.push({
      severity: 'info',
      category: 'Mixed Currency Units',
      ids: 'Accounts',
      summary: `Reported units vary across years: ${Array.from(unitsSeen).join(', ')}.`,
      handling: 'Normalized all amounts to a unified base unit internally with a live ₹ Lakhs / ₹ Crores toggle.',
    });
  }

  // Active Accounts map per FY
  const activeAccounts = new Map();
  accountsByFY.forEach((list, fy) => {
    if (list.length === 1) {
      activeAccounts.set(fy, { active: list[0], original: null });
      return;
    }
    const sorted = [...list].sort((a, b) => (a.isoDate || '').localeCompare(b.isoDate || ''));
    const revised = sorted.find((x) => /revised/i.test(String(x.raw.note || ''))) || sorted[sorted.length - 1];
    const original = sorted.find((x) => x !== revised) || null;
    revised.badges.push({ label: 'Revised (Active)', tone: 'blue' });
    if (original) {
      original.superseded = true;
      original.badges.push({ label: 'Superseded', tone: 'neutral' });
      const revDeltaL = toLakhs(revised.raw.revenue, revised.raw.unit) - toLakhs(original.raw.revenue, original.raw.unit);
      const profDeltaL = toLakhs(revised.raw.profit, revised.raw.unit) - toLakhs(original.raw.profit, original.raw.unit);
      rawIssues.push({
        severity: 'info',
        category: 'Revised Filing',
        ids: `${original.id} → ${revised.id}`,
        summary: `${formatFYLabel(fy)} has an original (${original.id}, ${formatIndianDate(original.isoDate)}) and a revised amendment (${revised.id}, ${formatIndianDate(revised.isoDate)}).`,
        handling: `Using ${revised.id} as active (${revDeltaL >= 0 ? '+' : ''}${revDeltaL.toFixed(1)}L rev, ${profDeltaL >= 0 ? '+' : ''}${profDeltaL.toFixed(1)}L profit vs. ${original.id}).`,
      });
    }
    activeAccounts.set(fy, { active: revised, original });
  });

  // 3. Determine full FY span
  const allFYs = parsedRecords.map((r) => r.fy).filter(Boolean).sort((a, b) => fyStartYear(a) - fyStartYear(b));
  const fyRange = allFYs.length > 0 ? generateFYRange(allFYs[0], allFYs[allFYs.length - 1]) : [];

  // 4. Build Annual Returns compliance strip
  const annualReturnByFY = new Map();
  parsedRecords
    .filter((r) => String(r.form).toLowerCase() === 'annual return')
    .forEach((r) => {
      if (r.fy) annualReturnByFY.set(r.fy, r);
    });

  const missingAnnualReturnFYs = fyRange.filter((fy) => !annualReturnByFY.has(fy));
  if (missingAnnualReturnFYs.length > 0) {
    rawIssues.push({
      severity: 'warning',
      category: 'Missing Annual Returns',
      ids: `${missingAnnualReturnFYs.length} of ${fyRange.length} FYs`,
      summary: `Annual Returns missing for: ${missingAnnualReturnFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Shown in the compliance strip; shareholder jumps cannot be pinned to an exact year in the gap.',
    });
  }

  // 5. Build Chart Data + Detect Missing FY Accounts & Suspected 100x Unit Error
  const preliminaryRows = fyRange.map((fy) => {
    const acc = activeAccounts.get(fy);
    if (!acc) {
      return {
        fy,
        label: formatFYLabel(fy),
        shortLabel: fy.replace('-', '–'),
        missing: true,
        revenueLakhs: null,
        profitLakhs: null,
        suspectedCrores: false,
      };
    }
    const { active, original } = acc;
    const revL = toLakhs(active.raw.revenue, active.raw.unit);
    const profL = toLakhs(active.raw.profit, active.raw.unit);
    const origRevL = original ? toLakhs(original.raw.revenue, original.raw.unit) : null;
    const origProfL = original ? toLakhs(original.raw.profit, original.raw.unit) : null;

    return {
      fy,
      label: formatFYLabel(fy),
      shortLabel: fy.replace('-', '–'),
      missing: false,
      id: active.id,
      unit: active.raw.unit,
      rawRevenue: active.raw.revenue,
      rawProfit: active.raw.profit,
      revenueLakhs: revL,
      profitLakhs: profL,
      originalId: original?.id || null,
      originalRevDeltaL: origRevL !== null ? revL - origRevL : null,
      originalProfDeltaL: origProfL !== null ? profL - origProfL : null,
      suspectedCrores: false,
      recordRef: active,
    };
  });

  // Missing Accounts check
  const missingAccountFYs = preliminaryRows.filter((r) => r.missing).map((r) => r.fy);
  if (missingAccountFYs.length > 0) {
    rawIssues.push({
      severity: 'critical',
      category: 'Missing Accounts',
      ids: missingAccountFYs.map(formatFYLabel).join(', '),
      summary: `No Accounts filing present for ${missingAccountFYs.map(formatFYLabel).join(', ')}.`,
      handling: 'Rendered as an explicit empty gap on the chart ("No accounts filed")—never interpolated.',
    });
  }

  // Heuristic for 100x unit mismatch
  for (let i = 1; i < preliminaryRows.length - 1; i++) {
    const prev = preliminaryRows[i - 1];
    const curr = preliminaryRows[i];
    const next = preliminaryRows[i + 1];
    if (
      !curr.missing &&
      !prev.missing &&
      !next.missing &&
      String(curr.unit).toLowerCase() === 'lakhs' &&
      curr.revenueLakhs > 0 &&
      prev.revenueLakhs / curr.revenueLakhs > 20 &&
      next.revenueLakhs / curr.revenueLakhs > 20
    ) {
      curr.suspectedCrores = true;
      curr.recordRef.badges.push({ label: 'Unit mismatch?', tone: 'red' });
      rawIssues.push({
        severity: 'critical',
        category: 'Probable Unit Mislabel',
        ids: curr.id,
        summary: `${curr.label} reports revenue ${curr.rawRevenue} and profit ${curr.rawProfit} with unit "${curr.unit}". Surrounding years suggest "crores" (${(curr.rawRevenue * 100).toFixed(0)} L / ${(curr.rawProfit * 100).toFixed(0)} L).`,
        handling: 'Flagged as "Needs verification" by default; not silently rewritten. Use the "Preview as ₹ Crores" toggle to compare.',
      });
    }
  }

  // 6. Loan chronology conflict detection
  const loansRegistered = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan registered');
  const loansRepaid = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'loan repaid');
  let loanConflict = null;

  loansRepaid.forEach((repaid) => {
    const match = loansRegistered.find(
      (reg) =>
        reg.raw.lender === repaid.raw.lender &&
        reg.raw.amount_inr === repaid.raw.amount_inr
    );
    if (match && repaid.isoDate && match.isoDate && repaid.isoDate < match.isoDate) {
      match.badges.push({ label: 'Date conflict', tone: 'red' });
      repaid.badges.push({ label: 'Date conflict', tone: 'red' });
      loanConflict = { registered: match, repaid };
      rawIssues.push({
        severity: 'critical',
        category: 'Chronology Conflict',
        ids: `${match.id} / ${repaid.id}`,
        summary: `Loan from ${repaid.raw.lender} (${formatExactINR(repaid.raw.amount_inr)}) shows repayment on ${formatIndianDate(repaid.isoDate)} — before registration on ${formatIndianDate(match.isoDate)}.`,
        handling: 'Loan status is flagged "Conflict / Check Filing Dates" instead of assuming it is cleanly closed.',
      });
    }
  });

  // 7. Share allotment note
  const allotments = parsedRecords.filter((r) => String(r.form).toLowerCase() === 'share allotment');
  const totalEquityRaisedINR = allotments.reduce((sum, r) => sum + (Number(r.raw.raised_inr) || 0), 0);
  if (allotments.length > 0) {
    rawIssues.push({
      severity: 'info',
      category: 'Missing Face Value',
      ids: allotments.map((a) => a.id).join(', '),
      summary: 'Share allotment lists total shares and amount raised, without face value vs. securities premium split.',
      handling: 'Displayed as total raised (and implied price per share) without guessing paid-up capital.',
    });
  }

  // Deduplicate issues defensively by (category + ids)
  const issueMap = new Map();
  rawIssues.forEach((item) => {
    const key = `${item.category}|${item.ids}`;
    if (!issueMap.has(key)) issueMap.set(key, item);
  });
  const issues = Array.from(issueMap.values());

  // Incorporation & Shareholders
  const incRecord = parsedRecords.find((r) => String(r.form).toLowerCase() === 'incorporation') || null;
  const arList = Array.from(annualReturnByFY.values()).sort((a, b) => fyStartYear(a.fy) - fyStartYear(b.fy));
  const earliestShareholders = arList[0]?.raw?.shareholders ?? null;
  const latestShareholders = arList[arList.length - 1]?.raw?.shareholders ?? null;

  const validAccountRows = preliminaryRows.filter((r) => !r.missing);
  const latestAccounts = validAccountRows[validAccountRows.length - 1] || null;

  const timelineByFY = fyRange.map((fy) => {
    const items = parsedRecords.filter((r) => r.fy === fy);
    return {
      fy,
      label: formatFYLabel(fy),
      items,
      hasAccounts: activeAccounts.has(fy),
      hasAnnualReturn: annualReturnByFY.has(fy),
    };
  });

  return {
    ok: true,
    data: {
      companyName,
      disclaimerNote,
      rawCount: rawInput.filings.length,
      cleanCount: parsedRecords.length,
      duplicateCount,
      incRecord,
      fyRange,
      chartRows: preliminaryRows,
      timelineByFY,
      issues,
      loanConflict,
      totalEquityRaisedINR,
      earliestShareholders,
      latestShareholders,
      latestAccounts,
      annualReturnCompliance: fyRange.map((fy) => ({
        fy,
        label: fy.replace('-', '–'),
        filed: annualReturnByFY.has(fy),
        id: annualReturnByFY.get(fy)?.id || null,
      })),
      missingAnnualReturnCount: missingAnnualReturnFYs.length,
    },
  };
}