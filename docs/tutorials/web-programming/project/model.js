// The sample is the result of running Skylog on examples/night.csv.
const example = {
  "observations": 3,
  "minutes": 75,
  "stations": [
    {
      "station": "Ridge, West",
      "observations": 1,
      "minutes": 30
    },
    {
      "station": "西湖",
      "observations": 2,
      "minutes": 45
    }
  ]
};

function totals(stations) {
  let observations = 0;
  let minutes = 0;
  for (const row of stations) {
    observations += row.observations;
    minutes += row.minutes;
  }
  return {observations, minutes};
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

// Return the reason for rejection, or null when the entire report agrees.
function reportError(report) {
  if (!isRecord(report) || !Array.isArray(report.stations)) return "shape";
  if (!isCount(report.observations) || !isCount(report.minutes)) return "counts";

  const names = new Set();
  for (const row of report.stations) {
    if (!isRecord(row) || typeof row.station !== "string" || !row.station.trim()) {
      return "badName";
    }
    if (names.has(row.station)) return "duplicate";
    names.add(row.station);
    if (!isCount(row.observations) || !isCount(row.minutes) || row.observations < 1 || row.minutes < 1) {
      return "rowCounts";
    }
    if (row.minutes < row.observations || row.minutes > 1440 * row.observations) {
      return "duration";
    }
  }

  const sum = totals(report.stations);
  if (sum.observations !== report.observations || sum.minutes !== report.minutes) {
    return "mismatch";
  }
  return null;
}

function visibleStations(report, query, order) {
  const term = query.toLowerCase();
  // A fresh array keeps sorting from changing report order.
  const matches = report.stations.filter(
    row => row.station.toLowerCase().includes(term)
  );
  if (order === "minutes") {
    matches.sort((a, b) => b.minutes - a.minutes);
  } else if (order === "name") {
    matches.sort((a, b) => {
      if (a.station < b.station) return -1;
      if (a.station > b.station) return 1;
      return 0;
    });
  }
  return matches;
}
