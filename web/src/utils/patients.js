import { onlyDigits } from "./format";

export function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

// Um paciente por telefone, com os dados do exame mais recente
export function buildPatientList(exams) {
  const byPhone = new Map();

  for (const exam of exams) {
    const phone = onlyDigits(exam.phone);
    if (!phone) continue;

    const when = `${exam.exam_date} ${exam.exam_time}`;
    const current = byPhone.get(phone);

    if (!current) {
      byPhone.set(phone, {
        name: exam.patient_name.trim(),
        phone,
        lastExamDate: exam.exam_date,
        lastExamName: exam.exam_name,
        count: 1,
        _when: when,
      });
    } else {
      current.count += 1;
      if (when > current._when) {
        current.name = exam.patient_name.trim();
        current.lastExamDate = exam.exam_date;
        current.lastExamName = exam.exam_name;
        current._when = when;
      }
    }
  }

  return [...byPhone.values()];
}

// Cada termo precisa ser prefixo de alguma palavra do nome ("ana li" -> "Ana Paula Lima")
export function searchPatients(patients, query, limit = 6) {
  const words = normalizeText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const first = words[0];

  return patients
    .map((patient) => {
      const name = normalizeText(patient.name);
      return { patient, name, nameWords: name.split(/\s+/) };
    })
    .filter(({ nameWords }) => words.every((word) => nameWords.some((part) => part.startsWith(word))))
    .sort((a, b) => {
      const aStarts = a.name.startsWith(first) ? 0 : 1;
      const bStarts = b.name.startsWith(first) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return b.patient._when.localeCompare(a.patient._when);
    })
    .slice(0, limit)
    .map(({ patient }) => patient);
}
