import User from "../models/User.js";
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client();

// Generate JWT token
const generateToken = (id)=>{ // here we are defining a function called generateToken that takes an id as an argument. This function is responsible for generating a JSON Web Token (JWT) for user authentication.
    if (!process.env.JWT_SECRET) { // Check if JWT_SECRET is configured
        throw new Error("JWT_SECRET is not configured");
    }
    return jwt.sign({id}, process.env.JWT_SECRET, {expiresIn: "30d"}) // here we are using the jwt.sign method to create a new token. The payload of the token is an object containing the user's id. The token is signed with a secret key (JWT_SECRET) and is set to expire in 30 days.
}

// const generateToken = (id) =>{
   // if(!process.env.JWT_SECRET){} 
//}

//Register user
export const register = async (req,res) => {
    try {
        const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const password = typeof req.body.password === "string" ? req.body.password : "";
        
        if (!name || !email || !password) {  // here we are checking if the name, email, or password fields are empty. If any of these fields are missing, we return a 400 Bad Request response with a message indicating that all fields are required.
            return res.status(400).json({success: false,message: "All fields are required"}); // 400 means bad request, we are sending a JSON response with success set to false and a message indicating that all fields are required.
        }

        //Check if user exists
        const existingUser = await User.findOne({email}) // here we are using the User model to check if a user with the provided email already exists in the database. The findOne method returns the first document that matches the query (in this case, the email). If a user is found, existingUser will contain that user's data; otherwise, it will be null.

        if(existingUser) return res.status(400).json({success: false,message: // 
            "User already exists"});

        //Hash password
        const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10)) // 


        //Create user
        const user = await User.create({name, email, password : hashedPassword}) // here we are creating a new user in the database with the provided name, email, and hashed password. The User.create method is an asynchronous operation that returns a promise, which resolves to the newly created user document.

        const token = generateToken(user._id); // here we are generating a JWT token for the newly created user by calling the generateToken function and passing the user's unique identifier (user._id) as an argument. This token will be used for authenticating the user in subsequent requests.

        const publicUser = user.toObject(); // 
        delete publicUser.password; //
        res.status(201).json({success: true, token, user: publicUser}) // Here 

    } catch (error) {
        console.error("Register error:", error)
        if (error.code === 11000) {
            return res.status(400).json({success: false, message: "User already exists"});
        }
        res.status(500).json({success: false, message: "Server error"}) // 
    }
}

// Login user

export const login = async (req,res) =>{
    try {
        const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if(!email || !password) return res.status(400).json({success: false, message : "All fields are required"});

        //Find user
        const user = await User.findOne({email})
        if(!user) return res.status(400).json({success: false, message : "Invalid credentials"});

        // agar user mil gaya then
        if(!user.password){
            return res.status(400).json({success: false, message: "This account uses Google Sign-In. Please continue with Google."});
        }
        // Check password
        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch){
            return res.status(400).json({success: false, message: "Invalid credentials"})
        }

        // now if password is also matching
        const token = generateToken(user._id); 
        
        const publicUser = user.toObject()
        delete publicUser.password; //  here we are removing the password field from the user object before sending it back in the response. This is a security measure to ensure that sensitive information (like the hashed password) is not exposed to the client.
        res.status(200).json({success: true, token, user: publicUser})

    } catch (error) {
        console.error("Login error:", error)
        res.status(500).json({success: false, message: "Server error"})
    }
}

// Google Sign-In / Sign-Up
export const googleAuth = async (req, res) => {
    try {
        const credential = typeof req.body.credential === "string" ? req.body.credential.trim() : "";
        if (!credential) {
            return res.status(400).json({ success: false, message: "Google credential is required" });
        }

        const clientId = process.env.GOOGLE_CLIENT_ID;
        if (!clientId) {
            return res.status(500).json({ success: false, message: "Google authentication is not configured on the server" });
        }

        const ticket = await googleClient.verifyIdToken({
            idToken: credential,
            audience: clientId,
        });
        const payload = ticket.getPayload();

        if (!payload || !payload.email || !payload.email_verified) {
            return res.status(401).json({ success: false, message: "Google email is not verified" });
        }

        const email = payload.email.trim().toLowerCase();
        const name = (payload.name || email.split("@")[0]).trim();
        const googleId = payload.sub;

        let user = await User.findOne({ email });
        if (!user) {
            user = await User.create({
                name,
                email,
                googleId,
                authProvider: "google",
            });
        } else if (!user.googleId) {
            user.googleId = googleId;
            await user.save();
        }

        const token = generateToken(user._id);
        const publicUser = user.toObject();
        delete publicUser.password;
        res.status(200).json({ success: true, token, user: publicUser });
    } catch (error) {
        console.error("Google auth error:", error.message);
        res.status(401).json({ success: false, message: "Google authentication failed" });
    }
}

// Get current user
export const getUser = async (req,res) =>{ // 
    try {
        const user = await User.findById(req.userId).select("-password"); // here 
        if(!user){
            return res.status(400).json({success: false, message: "User not found"})
        }

        res.json({success: true, user})

    } catch (error) {
        console.error("Get user error:", error.message)
        res.status(500).json({success: false, message: "Server error"})
    }
}