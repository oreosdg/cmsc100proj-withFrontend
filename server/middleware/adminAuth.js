/**
 * Middleware to allow only admin users to access a route.
 * Sends 401 if no user on request, or 403 if user is not an admin.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const adminOnly = (req, res, next) => {
  // Check if a user object was attached to the request by the authentication
  // middleware (protect). If not, the request is unauthorized.
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Not authorized - no user found",
    });
  }

  // Check if the authenticated user has admin privileges. Only users with
  // userType === "admin" are allowed to proceed. Regular customers or
  // unrecognized user types are denied.
  if (req.user.userType !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Access denied - admin privileges required",
    });
  }

  // User is authenticated and is an admin; allow the request to proceed.
  next();
};

module.exports = { adminOnly };
