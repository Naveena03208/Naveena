const STORAGE_KEY = "student-attendance-records";

const form = document.querySelector("#attendanceForm");
const nameInput = document.querySelector("#studentName");
const registerInput = document.querySelector("#registerNumber");
const dateInput = document.querySelector("#attendanceDate");
const statusInput = document.querySelector("#attendanceStatus");
const formMessage = document.querySelector("#formMessage");
const recordsBody = document.querySelector("#recordsBody");
const totalCount = document.querySelector("#totalCount");
const presentCount = document.querySelector("#presentCount");
const attendanceRate = document.querySelector("#attendanceRate");
const reportPanel = document.querySelector("#reportPanel");
const reportTitle = document.querySelector("#reportTitle");
const reportSummary = document.querySelector("#reportSummary");
const reportDetails = document.querySelector("#reportDetails");

let records = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
let generatedReport = null;

function getLocalDate() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function renderRecords() {
  const sortedRecords = [...records].sort((a, b) =>
    b.date.localeCompare(a.date) ||
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
  );

  recordsBody.replaceChildren();

  if (sortedRecords.length === 0) {
    const row = document.createElement("tr");
    row.className = "empty-row";
    const cell = document.createElement("td");
    cell.colSpan = 4;
    cell.textContent = "No attendance records yet. Add a student above to get started.";
    row.append(cell);
    recordsBody.append(row);
  } else {
    sortedRecords.forEach((record) => {
      const row = document.createElement("tr");
      const nameCell = document.createElement("td");
      const registerCell = document.createElement("td");
      const dateCell = document.createElement("td");
      const statusCell = document.createElement("td");
      const badge = document.createElement("span");

      nameCell.className = "student-cell";
      nameCell.textContent = record.name;
      registerCell.className = "register-cell";
      registerCell.textContent = record.registerNumber;
      dateCell.textContent = formatDate(record.date);
      badge.className = `badge ${record.status === "Present" ? "badge-present" : "badge-absent"}`;
      badge.textContent = record.status;
      statusCell.append(badge);
      row.append(nameCell, registerCell, dateCell, statusCell);
      recordsBody.append(row);
    });
  }

  const present = records.filter((record) => record.status === "Present").length;
  totalCount.textContent = String(records.length);
  presentCount.textContent = String(present);
  attendanceRate.textContent = records.length
    ? `${Math.round((present / records.length) * 100)}%`
    : "0%";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = nameInput.value.trim();
  const registerNumber = registerInput.value.trim();
  const date = dateInput.value;
  const status = statusInput.value;

  if (!name || !registerNumber || !date) {
    form.reportValidity();
    return;
  }

  const existingRecord = records.find((record) =>
    record.date === date &&
    record.registerNumber.toLowerCase() === registerNumber.toLowerCase()
  );

  if (existingRecord) {
    existingRecord.name = name;
    existingRecord.status = status;
    formMessage.textContent = "Attendance updated for this student and date.";
  } else {
    records.push({ name, registerNumber, date, status });
    formMessage.textContent = "Attendance saved successfully.";
  }

  saveRecords();
  renderRecords();
  reportPanel.hidden = true;
  generatedReport = null;
  form.reset();
  dateInput.value = date;
  nameInput.focus();
});

document.querySelector("#generateReport").addEventListener("click", () => {
  const date = dateInput.value;

  if (!date) {
    dateInput.reportValidity();
    return;
  }

  const dailyRecords = records
    .filter((record) => record.date === date)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
  const present = dailyRecords.filter((record) => record.status === "Present").length;
  const absent = dailyRecords.length - present;
  const percentage = dailyRecords.length
    ? Math.round((present / dailyRecords.length) * 100)
    : 0;

  generatedReport = { date, records: dailyRecords };
  reportTitle.textContent = `Report for ${formatDate(date)}`;
  reportSummary.textContent =
    `${dailyRecords.length} student${dailyRecords.length === 1 ? "" : "s"} recorded · ` +
    `${present} present · ${absent} absent · ${percentage}% attendance`;

  reportDetails.replaceChildren();
  if (dailyRecords.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No attendance records for this date.";
    reportDetails.append(item);
  } else {
    dailyRecords.forEach((record) => {
      const item = document.createElement("li");
      item.textContent = `${record.name} (${record.registerNumber}) — ${record.status}`;
      reportDetails.append(item);
    });
  }

  reportPanel.hidden = false;
});

document.querySelector("#downloadReport").addEventListener("click", () => {
  if (!generatedReport) return;

  const escapeCsv = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = [
    ["Student name", "Register number", "Date", "Status"],
    ...generatedReport.records.map((record) => [
      record.name,
      record.registerNumber,
      generatedReport.date,
      record.status
    ])
  ];

  const csv = lines.map((line) => line.map(escapeCsv).join(",")).join("\r\n");
  const file = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `attendance-${generatedReport.date}.csv`;
  link.click();
  URL.revokeObjectURL(url);
});

dateInput.value = getLocalDate();
renderRecords();