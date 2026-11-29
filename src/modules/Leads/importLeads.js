
import * as XLSX from 'xlsx';

// Remove completely empty rows
function removeEmptyRows(rows) {
  return rows.filter((row) =>
    row.some((cell) => String(cell ?? '').trim() !== '')
  );
}

// Convert CSV / Excel data into headers and row objects
function convertRowsToObjects(rawRows) {
  const cleanedRows = removeEmptyRows(rawRows);

  if (!cleanedRows.length) {
    throw new Error('File mein koi data nahi mila.');
  }

  const headers = cleanedRows[0].map((header, index) => {
    const value = String(header ?? '').trim();
    return value || `Column ${index + 1}`;
  });

  const rows = cleanedRows.slice(1).map((row) => {
    const item = {};

    headers.forEach((header, index) => {
      item[header] = String(row[index] ?? '').trim();
    });

    return item;
  });

  return { headers, rows };
}

// Read CSV and Excel files
async function readSpreadsheet(file) {
  const buffer = await file.arrayBuffer();

  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: true,
  });

  const firstSheetName = workbook.SheetNames[0];

  if (!firstSheetName) {
    throw new Error('Excel sheet nahi mili.');
  }

  const worksheet = workbook.Sheets[firstSheetName];

  const rawRows = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: '',
    raw: false,
  });

  return convertRowsToObjects(rawRows);
}

// Read text from PDF
async function readPdf(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');

  const buffer = await file.arrayBuffer();

  const pdf = await pdfjs.getDocument({
    data: new Uint8Array(buffer),
    disableWorker: true,
  }).promise;

  const extractedLines = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();

    const lineGroups = {};

    content.items.forEach((item) => {
      if (!item.str || !item.str.trim()) return;

      const y = Math.round(item.transform[5]);
      const key = String(y);

      if (!lineGroups[key]) {
        lineGroups[key] = [];
      }

      lineGroups[key].push({
        x: item.transform[4],
        text: item.str.trim(),
      });
    });

    Object.keys(lineGroups)
      .sort((a, b) => Number(b) - Number(a))
      .forEach((key) => {
        const line = lineGroups[key]
          .sort((a, b) => a.x - b.x)
          .map((item) => item.text)
          .join(' ');

        if (line.trim()) {
          extractedLines.push(line.trim());
        }
      });
  }

  if (!extractedLines.length) {
    throw new Error(
      'PDF se text nahi mila. Ho sakta hai PDF scanned image ho.'
    );
  }

  return {
    headers: ['Extracted text'],
    rows: extractedLines.map((line) => ({
      'Extracted text': line,
    })),
    pdfText: true,
  };
}

// Main import function
export async function parseLeadImportFile(file) {
  if (!file) {
    throw new Error('Please file select karein.');
  }

  const extension = file.name.split('.').pop().toLowerCase();

  if (['csv', 'xlsx', 'xls'].includes(extension)) {
    const result = await readSpreadsheet(file);

    return {
      ...result,
      fileType: extension,
      pdfText: false,
    };
  }

  if (extension === 'pdf') {
    const result = await readPdf(file);

    return {
      ...result,
      fileType: 'pdf',
    };
  }

  throw new Error('Sirf CSV, Excel aur PDF files supported hain.');
}
