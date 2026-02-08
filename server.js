const express = require('express');
const { execSync } = require('child_process');
const fs = require('fs');
const app = express();

app.use(express.json({ limit: '50mb' }));

const PORT = process.env.PORT || 3000;

app.post('/render', (req, res) => {
  try {
    const { command } = req.body;

    if (!command) {
      return res.status(400).json({ error: 'No command provided' });
    }

    // Create temp directory if it doesn't exist
    if (!fs.existsSync('/tmp/n8n')) {
      fs.mkdirSync('/tmp/n8n', { recursive: true });
    }

    console.log('Executing command:', command);
    execSync(command, { timeout: 600000, maxBuffer: 1024 * 1024 * 100 });

    const outputPath = '/tmp/n8n/final_output.mp4';

    if (!fs.existsSync(outputPath)) {
      return res.status(500).json({ error: 'Output file not found after rendering' });
    }

    const video = fs.readFileSync(outputPath);
    res.set('Content-Type', 'video/mp4');
    res.set('Content-Disposition', 'attachment; filename="final_output.mp4"');
    res.send(video);

    // Cleanup
    fs.unlinkSync(outputPath);
  } catch (err) {
    console.error('Render error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', ffmpeg: true });
});

app.listen(PORT, () => {
  console.log(`FFmpeg server running on port ${PORT}`);
});
