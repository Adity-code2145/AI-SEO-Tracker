import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name : {type: String, required: true, trim: true},
    email: {type: String, required : true, unique : true, lowercase: true, trim: true},
    password : {type: String, required: function () { return !this.googleId; }},
    googleId: {type: String, default: null, sparse: true},
    authProvider: {type: String, enum: ["local", "google"], default: "local"},
    plan: {type: String, enum : ["free", "pro"], default: "free"},
    analysisCount: {type: Number, default: 0},
    lastAnalysisDate : { type: Date, default: null},
},{timestamps : true})

const User = mongoose.model("User", userSchema) // Here key value pair me hai 

export default User;
