function errorHandler(err, req, res, next) {
  console.error('[ERROR]', err.message || err);

  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Ya existe un registro con ese valor único.' });
  }

  if (err.name === 'ZodError') {
    return res.status(422).json({
      error: 'Datos inválidos.',
      details: err.errors.map(e => ({ campo: e.path.join('.'), mensaje: e.message })),
    });
  }

  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Error interno del servidor.' });
}

module.exports = errorHandler;
