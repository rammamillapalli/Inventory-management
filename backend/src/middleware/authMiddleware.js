import { verifyAuthToken } from "../utils/auth.js";
import { getUserById } from "../services/authService.js";

export async function requireAuth(request, response, next) {
  try {
    const header = request.headers.authorization ?? "";
    const [, token] = header.split(" ");

    if (!token) {
      response.status(401).json({ message: "Authentication required." });
      return;
    }

    const payload = verifyAuthToken(token);
    const user = await getUserById(payload.sub);

    if (!user) {
      response.status(401).json({ message: "Invalid session." });
      return;
    }

    request.user = user;
    next();
  } catch (_error) {
    response.status(401).json({ message: "Invalid or expired session." });
  }
}
