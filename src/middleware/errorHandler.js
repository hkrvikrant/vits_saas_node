function errorHandler(error, _req, res, _next) {
  const status = error.status || 500;
  if (status >= 500) {
    console.error(error);
  }
  res.status(status).json({
    error: {
      code: error.code || 'server_error',
      message: status >= 500 ? 'Something went wrong.' : error.message,
    },
  });
}

module.exports = { errorHandler };
