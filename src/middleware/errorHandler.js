function errorHandler(error, _req, res, _next) {
  if (error.type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'invalid_json', message: 'The request could not be read.' },
    });
    return;
  }
  if (error.type === 'entity.too.large') {
    res.status(413).json({
      error: { code: 'payload_too_large', message: 'That request is too large.' },
    });
    return;
  }

  let status = error.status || 500;
  let code = error.code || 'server_error';
  let message = error.message || 'The request could not be completed.';

  if (error.name === 'SequelizeUniqueConstraintError') {
    status = 409;
    code = 'already_exists';
    message = 'That record already exists.';
  } else if (error.name === 'SequelizeValidationError') {
    status = 400;
    code = 'invalid_input';
    message = 'Check the details and try again.';
  } else if (status >= 500) {
    console.error(error);
    code = 'server_error';
    message = 'Something went wrong. Try again.';
  }

  res.status(status).json({
    error: { code, message },
  });
}

function notFound(_req, res) {
  res.status(404).json({
    error: {
      code: 'not_found',
      message: 'That request is not available.',
    },
  });
}

module.exports = { errorHandler, notFound };
