module.exports = {
  apps: [
    {
      name: 'ifrs-voluntariado-api',
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',
      watch: process.env.WATCH === 'true',
      ignore_watch: ['node_modules', 'logs'],
      env_development: {
        NODE_ENV: 'development',
        WATCH: 'false',
      },
      env_production: {
        NODE_ENV: 'production',
        WATCH: 'false',
      },
      error_file: 'logs/err.log',
      out_file: 'logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      max_memory_restart: '300M',
    },
  ],
}
