const fs = require('fs');
const path = require('path');
const { ZipArchive } = require('archiver');

const outputFilePath = path.join(__dirname, '..', 'mg-travels-complete-project.zip');
const output = fs.createWriteStream(outputFilePath);
const archive = new ZipArchive({ zlib: { level: 9 } });

output.on('close', () => {
  const sizeMb = (fs.statSync(outputFilePath).size / 1024 / 1024).toFixed(2);
  console.log(`✅ Successfully generated ${outputFilePath} (${sizeMb} MB)`);
});

archive.on('error', (err) => {
  throw err;
});

archive.pipe(output);

// Glob all files except build artifacts and node_modules
archive.glob('**/*', {
  cwd: path.join(__dirname, '..'),
  ignore: [
    'node_modules/**',
    'dist/**',
    '.git/**',
    '.vite/**',
    '*.zip',
    '*.log',
    '.env',
    '.env.local',
    '.aistudio/**',
  ],
  dot: true,
});

archive.finalize();
