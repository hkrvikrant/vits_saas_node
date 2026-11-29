module.exports = {
  apps: [
    {
      name: 'vits-saas-api',
      script: 'src/server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        HOST: '0.0.0.0',
        PORT: 4000,
      },
    },
  ],
};
