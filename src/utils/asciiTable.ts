/**
 * Formats standard JSON array results from SQL queries into 
 * standard MySQL CLI ASCII tables.
 */
export function formatASCIITable(data: any): string {
  if (!data) return 'Empty set';
  
  // If it's a number (affected rows / count)
  if (typeof data === 'number') {
    return `Query OK, ${data} rows affected`;
  }
  
  // If it's empty array
  if (Array.isArray(data) && data.length === 0) {
    return 'Empty set (0.00 sec)';
  }

  // Normalize single object into array
  const rows = Array.isArray(data) ? data : [data];
  
  // Extract all unique headers across all rows
  const headers = Array.from(
    new Set(rows.flatMap(row => (row && typeof row === 'object') ? Object.keys(row) : []))
  );

  if (headers.length === 0) {
    return String(data);
  }

  // Calculate the column widths
  const colWidths: { [key: string]: number } = {};
  
  headers.forEach(header => {
    colWidths[header] = header.length;
  });

  rows.forEach(row => {
    if (!row) return;
    headers.forEach(header => {
      const val = row[header];
      let valStr = '';
      if (val === null || val === undefined) {
        valStr = 'NULL';
      } else if (typeof val === 'object') {
        valStr = JSON.stringify(val);
      } else {
        valStr = String(val);
      }
      // Truncate very long rows (like deep descriptions or image URLs) to keep display tidy
      if (valStr.length > 40) {
        valStr = valStr.substring(0, 37) + '...';
      }
      colWidths[header] = Math.max(colWidths[header], valStr.length);
    });
  });

  // Construct horizontal separator: +-----+---------------+
  const makeSeparator = () => {
    return '+' + headers.map(header => '-'.repeat(colWidths[header] + 2)).join('+') + '+';
  };

  // Construct table row: | id  | name          |
  const makeRow = (contentObj: { [key: string]: string }, isHeader = false) => {
    return '| ' + headers.map(header => {
      const val = contentObj[header] || '';
      const padLength = colWidths[header] - val.length;
      
      // Right-align numbers, left-align strings
      const isNum = !isHeader && !isNaN(Number(val)) && val.trim() !== '';
      if (isNum) {
        return ' '.repeat(padLength) + val;
      } else {
        return val + ' '.repeat(padLength);
      }
    }).join(' | ') + ' |';
  };

  const lines: string[] = [];
  const separator = makeSeparator();

  // Add top separator
  lines.push(separator);

  // Add header
  const headerObj: { [key: string]: string } = {};
  headers.forEach(h => { headerObj[h] = h; });
  lines.push(makeRow(headerObj, true));

  // Add middle separator
  lines.push(separator);

  // Add rows
  rows.forEach(row => {
    if (!row) return;
    const rowObj: { [key: string]: string } = {};
    headers.forEach(header => {
      const val = row[header];
      let valStr = '';
      if (val === null || val === undefined) {
        valStr = 'NULL';
      } else if (typeof val === 'object') {
        valStr = JSON.stringify(val);
      } else {
        valStr = String(val);
      }
      // Truncate
      if (valStr.length > 40) {
        valStr = valStr.substring(0, 37) + '...';
      }
      rowObj[header] = valStr;
    });
    lines.push(makeRow(rowObj));
  });

  // Add bottom separator
  lines.push(separator);

  // Add row count footer
  const count = rows.length;
  lines.push(`${count} ${count === 1 ? 'row' : 'rows'} in set (0.01 sec)`);

  return lines.join('\n');
}
