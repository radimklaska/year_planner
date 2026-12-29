// Cells per row: the most a month can need (6 empty + 31 days)
const CELLS_PER_ROW = 37;

// Printable area in mm: A0 landscape minus the @page margin and the body padding
// (10mm + 10mm on each side, see the print styles in styles.css)
const PRINT_WIDTH_MM = 1189 - 40;
const PRINT_HEIGHT_MM = 841 - 40;

// Get year from URL parameter; anything other than 1-9999 falls back to the current year
function getYearFromURL() {
    const yearParam = new URLSearchParams(window.location.search).get('year');
    const currentYear = new Date().getFullYear();

    if (yearParam === 'next') {
        return currentYear + 1;
    }
    const year = /^\d{1,4}$/.test(yearParam) ? Number(yearParam) : 0;
    return year >= 1 ? year : currentYear;
}

// new Date(year, ...) reads years 0-99 as 1900-1999, setFullYear() does not
function makeDate(year, month, day) {
    const date = new Date(2000, 0, 1);
    date.setFullYear(year, month, day);
    return date;
}

// Get the day of week for a given date (0 = Monday, 6 = Sunday)
function getDayOfWeek(year, month, day) {
    return (makeDate(year, month, day).getDay() + 6) % 7;
}

// Get number of days in a month
function getDaysInMonth(year, month) {
    return makeDate(year, month + 1, 0).getDate();
}

// Saturday and Sunday columns
function isWeekend(cellPosition) {
    return cellPosition % 7 >= 5;
}

// Get month name
function getMonthName(month) {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return monthNames[month];
}

// Generate calendar for a specific month
function generateMonth(year, month) {
    const monthRow = document.createElement('div');
    monthRow.className = 'month-row';

    // Month name
    const monthNameDiv = document.createElement('div');
    monthNameDiv.className = 'month-name';
    monthNameDiv.textContent = getMonthName(month);
    monthRow.appendChild(monthNameDiv);

    // Days grid
    const daysGrid = document.createElement('div');
    daysGrid.className = 'days-grid';

    // Get first day of month and number of days
    const firstDayOfWeek = getDayOfWeek(year, month, 1);
    const daysInMonth = getDaysInMonth(year, month);

    // Leading empty cells, the days, then trailing empty cells up to a full row
    for (let i = 0; i < CELLS_PER_ROW; i++) {
        const day = i - firstDayOfWeek + 1;
        const cell = document.createElement('div');
        cell.className = 'day-cell';
        if (day >= 1 && day <= daysInMonth) {
            cell.textContent = day;
        } else {
            cell.classList.add('empty');
        }
        if (isWeekend(i)) {
            cell.classList.add('weekend');
        }
        daysGrid.appendChild(cell);
    }

    monthRow.appendChild(daysGrid);
    return monthRow;
}

// Generate day of week header
function generateDayHeader() {
    const headerRow = document.createElement('div');
    headerRow.className = 'header-row';

    // Empty cell for month name column
    const emptyHeader = document.createElement('div');
    emptyHeader.className = 'month-name';
    headerRow.appendChild(emptyHeader);

    // Days grid header
    const daysHeaderGrid = document.createElement('div');
    daysHeaderGrid.className = 'days-grid';

    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    for (let i = 0; i < CELLS_PER_ROW; i++) {
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        dayHeader.textContent = dayNames[i % 7];
        if (isWeekend(i)) {
            dayHeader.classList.add('weekend');
        }
        daysHeaderGrid.appendChild(dayHeader);
    }

    headerRow.appendChild(daysHeaderGrid);
    return headerRow;
}

// Generate full year calendar
function generateCalendar(year) {
    const container = document.getElementById('calendar-container');
    container.innerHTML = '';

    // Year title
    const yearTitle = document.createElement('h2');
    yearTitle.className = 'year-title';
    yearTitle.textContent = year;
    container.appendChild(yearTitle);

    // Day of week header
    const dayHeader = generateDayHeader();
    container.appendChild(dayHeader);

    // Generate all 12 months
    for (let month = 0; month < 12; month++) {
        const monthRow = generateMonth(year, month);
        container.appendChild(monthRow);
    }
}

// Number settings: input id -> localStorage key and the CSS variable used in styles.css
const SIZE_SETTINGS = {
    cellWidth: { key: 'calendarCellWidth', cssVar: '--cell-width' },
    cellHeight: { key: 'calendarCellHeight', cssVar: '--cell-height' },
    fontSize: { key: 'calendarFontSize', cssVar: '--font-size' },
    yearTitleSize: { key: 'calendarYearTitleSize', cssVar: '--year-title-size' }
};

// A number within the input's min/max (an input being edited can be empty)
function isValidSize(input, value) {
    return value !== null && value !== '' &&
        Number(value) >= Number(input.min) && Number(value) <= Number(input.max);
}

// Shrink the calendar so that all of it fits on one A0 page; never enlarge it
function fitToPage() {
    const container = document.getElementById('calendar-container');
    const pxPerMM = 96 / 25.4;
    const scale = Math.min(
        1,
        PRINT_WIDTH_MM * pxPerMM / container.scrollWidth,
        PRINT_HEIGHT_MM * pxPerMM / container.scrollHeight
    );
    // Round down, so that rounding never pushes the last column or row off the page
    document.documentElement.style.setProperty('--print-zoom', Math.floor(scale * 1000) / 1000);
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    const year = getYearFromURL();
    // Also the suggested file name for "Save as PDF"
    document.title = `Year Planner ${year}`;
    generateCalendar(year);

    // Size settings: load the saved value, then apply and save every valid change
    for (const [id, { key, cssVar }] of Object.entries(SIZE_SETTINGS)) {
        const input = document.getElementById(id);
        const apply = () => document.documentElement.style.setProperty(cssVar, `${input.value}mm`);

        const saved = localStorage.getItem(key);
        if (isValidSize(input, saved)) {
            input.value = saved;
        }
        apply();

        input.addEventListener('input', function() {
            if (!isValidSize(input, input.value)) return;
            apply();
            localStorage.setItem(key, input.value);
        });
    }

    // Year title visibility
    const yearTitle = document.querySelector('.year-title');
    const showYearTitleCheckbox = document.getElementById('showYearTitle');
    const savedShowYearTitle = localStorage.getItem('calendarShowYearTitle');
    if (savedShowYearTitle !== null) {
        showYearTitleCheckbox.checked = savedShowYearTitle === 'true';
    }
    yearTitle.classList.toggle('hidden', !showYearTitleCheckbox.checked);

    showYearTitleCheckbox.addEventListener('change', function() {
        yearTitle.classList.toggle('hidden', !this.checked);
        localStorage.setItem('calendarShowYearTitle', this.checked);
    });

    // Runs for the Print button and for Ctrl+P / Cmd+P
    window.addEventListener('beforeprint', fitToPage);
    document.getElementById('printButton').addEventListener('click', () => window.print());
});
