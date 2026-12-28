import express from "express";
import { getUser, googleAuth, login, register } from "../controllers/authController.js";
import auth from "../middleware/auth.js";

const authRouter = express.Router();

authRouter.post('/register', register); // here we define a POST route for user registration. When a request is made to '/register', the register function from authController.js will handle it.
authRouter.post('/login', login);
authRouter.post('/google', googleAuth);
authRouter.get('/user',auth,getUser);

// Note karo ki /register aur /login par koi middleware nahi hai (koi bhi access kar sakta hai).
// Lekin /user route ke beech me auth middleware laga hai — bina valid token ke koi profile nahi dekh sakta!

export default authRouter;