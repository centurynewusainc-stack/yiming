const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');

function getStateFile() {
  return process.env.SHARE_STATE_FILE || path.join(dataDir, 'share-state.json');
}

function getTempStateFile() {
  const stateFile = getStateFile();
  const extension = path.extname(stateFile);
  const baseName = extension ? stateFile.slice(0, -extension.length) : stateFile;
  return `${baseName}.tmp${extension || '.json'}`;
}

function ensureDataDir() {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
}

function createEmptyState() {
  return {
    anonymousUsers: [],
    shareSnapshots: [],
    consultationRecords: [],
  };
}

function loadShareState() {
  const stateFile = getStateFile();
  ensureDataDir();

  if (!fs.existsSync(stateFile)) {
    return createEmptyState();
  }

  try {
    const raw = fs.readFileSync(stateFile, 'utf8');
    const parsed = JSON.parse(raw);

    return {
      anonymousUsers: Array.isArray(parsed.anonymousUsers) ? parsed.anonymousUsers : [],
      shareSnapshots: Array.isArray(parsed.shareSnapshots) ? parsed.shareSnapshots : [],
      consultationRecords: Array.isArray(parsed.consultationRecords) ? parsed.consultationRecords : [],
    };
  } catch (error) {
    console.error('Failed to load share state, falling back to empty state:', error);
    return createEmptyState();
  }
}

function saveShareState(state) {
  const stateFile = getStateFile();
  const tempStateFile = getTempStateFile();
  ensureDataDir();
  const serialized = JSON.stringify(state, null, 2);

  fs.writeFileSync(tempStateFile, serialized, 'utf8');
  fs.renameSync(tempStateFile, stateFile);
}

module.exports = {
  loadShareState,
  saveShareState,
  getStateFile,
};
