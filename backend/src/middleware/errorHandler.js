export function errorHandler(error, _request, response, _next) {
  console.error(error);

  if (error.code === "ECONNREFUSED") {
    response.status(500).json({ message: "Database connection failed. Check DATABASE_URL." });
    return;
  }

  response.status(500).json({ message: "Something went wrong while processing the request." });
}
