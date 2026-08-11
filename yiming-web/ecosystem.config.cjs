const developmentApp = {
  name: 'yiming-web-dev',
  script: './node_modules/vite/bin/vite.js',
  args: ['--host', '0.0.0.0', '--port', '5173'],
  exec_mode: 'fork',
  instances: 1,
  autorestart: true,
  watch: false,
  restart_delay: 1_000,
  max_memory_restart: '300M',
  time: true,
  env: { NODE_ENV: 'development' },
  error_file: './logs/yiming-web-error.log',
  out_file: './logs/yiming-web-output.log',
  merge_logs: true,
}

module.exports = { apps: [developmentApp] }
