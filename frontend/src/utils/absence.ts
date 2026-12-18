export interface NormalizedAbsenceSummary {
  total: number;
  sick: number;
  valid: number;
  invalid: number;
  late: number;
}

const toNumber = (value: unknown): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

export function normalizeAbsenceSummary(raw: unknown): NormalizedAbsenceSummary {
  const result: NormalizedAbsenceSummary = {
    total: 0,
    sick: 0,
    valid: 0,
    invalid: 0,
    late: 0,
  };

  const classify = (label: string, count: number) => {
    const k = label.toLowerCase();
    if (k.includes('болезн') || k.includes('sick')) {
      result.sick += count;
    } else if (k.includes('неуважит') || k.includes('unexcused') || k.includes('invalid')) {
      result.invalid += count;
    } else if (k.includes('уважит') || k.includes('excused') || k === 'valid') {
      result.valid += count;
    } else if (k.includes('опоздан') || k.includes('late')) {
      result.late += count;
    }
  };

  const visit = (node: unknown, depth = 0) => {
    if (depth > 5 || node === null || node === undefined) return;

    if (Array.isArray(node)) {
      for (const item of node) visit(item, depth + 1);
      return;
    }

    if (typeof node !== 'object') return;
    const obj = node as Record<string, unknown>;

    // Вариант { absence_type: "Болезнь", count: 1 }
    const label =
      obj.absence_type ?? obj.absenceType ?? obj.type ?? obj.name ?? obj.kind;
    const count =
      obj.count ?? obj.total ?? obj.value ?? obj.amount ?? obj.cnt;
    if (typeof label === 'string' && count !== undefined) {
      classify(label, toNumber(count));
    }

    // Вариант { "Болезнь": 1, ... } или { sick: 1, invalid: 0 }
    for (const [key, val] of Object.entries(obj)) {
      const isNumeric =
        typeof val === 'number' ||
        (typeof val === 'string' && val.trim() !== '' && !Number.isNaN(Number(val)));

      if (isNumeric) {
        classify(key, toNumber(val));
      } else if (val && typeof val === 'object') {
        visit(val, depth + 1);
      }
    }
  };

  visit(raw);

  // Явный total из ответа сервера
  let explicitTotal: number | undefined;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>;
    const t = o.total ?? o.count ?? o.all ?? o.total_count;
    if (t !== undefined) explicitTotal = toNumber(t);
  }

  const computed = result.sick + result.valid + result.invalid + result.late;
  result.total = explicitTotal !== undefined ? explicitTotal : computed;

  return result;
}