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

    // Create temp directory
    if (!fs.existsSync('/tmp/n8n')) {
      fs.mkdirSync('/tmp/n8n', { recursive: true });
    }

    // Save the shell script to a file and execute it
    const scriptPath = '/tmp/n8n/render_script.sh';
    fs.writeFileSync(scriptPath, command, { mode: 0o755 });

    console.log('Executing render script...');
    const output = execSync(`sh ${scriptPath}`, {
      timeout: 900000, // 15 minutes max
      maxBuffer: 1024 * 1024 * 100,
      cwd: '/tmp/n8n'
    });
    console.log('Script output:', output.toString().slice(-500));

    const outputPath = '/tmp/n8n/final_output.mp4';

    if (!fs.existsSync(outputPath)) {
      return res.status(500).json({ error: 'Output file not found after rendering' });
    }

    const video = fs.readFileSync(outputPath);
    res.set('Content-Type', 'video/mp4');
    res.set('Content-Disposition', 'attachment; filename="final_output.mp4"');
    res.send(video);

    // Cleanup all temp files
    execSync('rm -rf /tmp/n8n/video_* /tmp/n8n/audio_* /tmp/n8n/merged_* /tmp/n8n/file_list.txt /tmp/n8n/render_script.sh /tmp/n8n/final_output.mp4 /tmp/n8n/ffmpeg2pass*', {
      timeout: 10000
    });
  } catch (err) {
    console.error('Render error:', err.message);
    if (err.stderr) console.error('Stderr:', err.stderr.toString().slice(-1000));
    res.status(500).json({ error: err.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', ffmpeg: true });
});

app.listen(PORT, () => {
  console.log(`FFmpeg server running on port ${PORT}`);
});