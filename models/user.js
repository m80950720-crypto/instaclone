const mongoose = require('mongoose');
const plm = require('passport-local-mongoose');

// MongoDB connection
mongoose.connect("mongodb://127.0.0.1:27017/instaclone");

const userSchema = mongoose.Schema({
  username: String,
  name: String,
  email: String,
  picture: {
    type: String,
    default: "def.png"
  },
  bio: String,
  contact: String,

  posts: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "post"
  }],

  stories: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "story"
  }],

  saved: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "post"
  }],

  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "user"
  }],

  following: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: "user"
  }]
});

userSchema.plugin(plm);

module.exports = mongoose.model("user", userSchema);