const asyncHandler = require('../../utils/asyncHandler.js');
const apiResponse = require('../../utils/apiResponse.js');
const { registerUser, loginUser, refreshAccessToken } = require('./auth.service.js');
const { findUserById } = require('./auth.repository.js');
const env = require('../../config/env.js');

/**
 * Attributes shared by every write to the refresh cookie.
 *
 * `sameSite`/`secure`/`domain` come from config because the right combination
 * depends on deployment topology:
 *   - same origin (app.example.com + app.example.com/api): strict, host-only
 *   - separate hosts (app.vercel.app + api.onrender.com): none + secure
 * Logout must clear the cookie with the *same* attributes, otherwise the
 * browser keeps a cookie it was told to delete.
 */
const baseCookieOptions = () => {
    const options = {
        httpOnly: true,
        secure: env.cookie.secure,
        sameSite: env.cookie.sameSite,
        path: '/',
    };
    if (env.cookie.domain) options.domain = env.cookie.domain;
    return options;
};

const COOKIE_OPTIONS = {
    ...baseCookieOptions(),
    // Matches REFRESH_EXPIRES_IN so the cookie cannot outlive (or die before)
    // the token it carries.
    maxAge: env.cookie.refreshMaxAgeMs,
};

const register = asyncHandler(async (req, res) => {
    const user = await registerUser(req.body);
    const response = new apiResponse(201, user, 'User registered successfully');
    res.status(response.statusCode).json(response);
})
const login = asyncHandler(async (req, res) => {
    const { user, tokens } = await loginUser(req.body);
    res.cookie('refreshToken', tokens.refreshToken, COOKIE_OPTIONS);
    const response = new apiResponse(200, { user, accessToken: tokens.accessToken }, 'Login successful');
    res.status(response.statusCode).json(response);
});
const logout = asyncHandler(async (req, res) => {
    res.clearCookie('refreshToken', baseCookieOptions());
    const response = new apiResponse(200, {}, 'Logout successful');
    res.status(response.statusCode).json(response);
});
const getMe = asyncHandler(async (req, res) => {
    const user = await findUserById(req.user.id);
    const response = new apiResponse(200, user, 'Current user profile fetched successfully');
    res.status(response.statusCode).json(response);
});
const refresh = asyncHandler(async (req, res) => {
    const refreshToken = req.cookies.refreshToken;
    const { accessToken } = await refreshAccessToken(refreshToken);
    const response = new apiResponse(200, { accessToken }, 'Access Token refreshed successfully');
    res.status(response.statusCode).json(response);
});

module.exports = {
    register,
    login, logout, getMe, refresh
}
