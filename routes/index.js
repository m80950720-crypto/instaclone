
var express = require("express");
var router = express.Router();
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;

const userModel = require("../models/user");
const postModel = require("./posts");
const storyModel = require("./story");
const upload = require("./multer");
const utils = require("../utils/utils");

passport.use(new LocalStrategy(userModel.authenticate()));

// HOME
router.get("/", function (req, res) {
  res.render("index", { footer: false });
});

// LOGIN PAGE
router.get("/login", function (req, res) {
  res.render("login", { footer: false });
});

// LIKE POST
router.get("/like/:postid", async function (req, res) {
  try {
    const post = await postModel.findById(req.params.postid);
    const user = await userModel.findOne({
      username: req.session.passport.user
    });

    if (!post || !user) {
      return res.status(404).send("Post or user not found");
    }

    if (post.like.indexOf(user._id) === -1) {
      post.like.push(user._id);
    } else {
      post.like.splice(post.like.indexOf(user._id), 1);
    }

    await post.save();
    res.json(post);
  } catch (error) {
    console.log("Like error:", error);
    res.status(500).send(error.message);
  }
});

// FEED
router.get("/feed", isLoggedIn, async function (req, res) {
  try {
    let user = await userModel
      .findOne({ username: req.session.passport.user })
      .populate("posts");

    if (!user) return res.redirect("/login");

    let stories = await storyModel.find({
      user: { $ne: user._id }
    }).populate("user");

    var uniq = {};

    var filtered = stories.filter(item => {
      if (item.user && !uniq[item.user.id]) {
        uniq[item.user.id] = " ";
        return true;
      }
      return false;
    });

    let posts = await postModel.find().populate("user");

    res.render("feed", {
      footer: true,
      user,
      posts,
      stories: filtered,
      dater: utils.formatRelativeTime
    });
  } catch (error) {
    console.log("Feed error:", error);
    res.status(500).send(error.message);
  }
});

// PROFILE
router.get("/profile", isLoggedIn, async function (req, res) {
  try {
    let user = await userModel
      .findOne({ username: req.session.passport.user })
      .populate("posts")
      .populate("saved");

    res.render("profile", { footer: true, user });
  } catch (error) {
    console.log("Profile error:", error);
    res.status(500).send(error.message);
  }
});

// OTHER USER PROFILE
router.get("/profile/:user", isLoggedIn, async function (req, res) {
  try {
    let user = await userModel.findOne({
      username: req.session.passport.user
    });

    if (user.username === req.params.user) {
      return res.redirect("/profile");
    }

    let userprofile = await userModel
      .findOne({ username: req.params.user })
      .populate("posts");

    res.render("userprofile", {
      footer: true,
      userprofile,
      user
    });
  } catch (error) {
    console.log("Other profile error:", error);
    res.status(500).send(error.message);
  }
});

// FOLLOW
router.get("/follow/:userid", isLoggedIn, async function (req, res) {
  try {
    let followKarneWaala = await userModel.findOne({
      username: req.session.passport.user
    });

    let followHoneWaala = await userModel.findById(req.params.userid);

    if (!followKarneWaala || !followHoneWaala) {
      return res.status(404).send("User not found");
    }

    if (followKarneWaala.following.indexOf(followHoneWaala._id) !== -1) {
      let index = followKarneWaala.following.indexOf(followHoneWaala._id);
      followKarneWaala.following.splice(index, 1);

      let index2 = followHoneWaala.followers.indexOf(followKarneWaala._id);
      if (index2 !== -1) {
        followHoneWaala.followers.splice(index2, 1);
      }
    } else {
      followHoneWaala.followers.push(followKarneWaala._id);
      followKarneWaala.following.push(followHoneWaala._id);
    }

    await followHoneWaala.save();
    await followKarneWaala.save();

    res.redirect("back");
  } catch (error) {
    console.log("Follow error:", error);
    res.status(500).send(error.message);
  }
});

// SEARCH PAGE
router.get("/search", isLoggedIn, async function (req, res) {
  let user = await userModel.findOne({
    username: req.session.passport.user
  });

  res.render("search", { footer: true, user });
});

// SAVE POST
router.get("/save/:postid", isLoggedIn, async function (req, res) {
  try {
    let user = await userModel.findOne({
      username: req.session.passport.user
    });

    if (user.saved.indexOf(req.params.postid) === -1) {
      user.saved.push(req.params.postid);
    } else {
      var index = user.saved.indexOf(req.params.postid);
      user.saved.splice(index, 1);
    }

    await user.save();
    res.json(user);
  } catch (error) {
    console.log("Save error:", error);
    res.status(500).send(error.message);
  }
});

// SEARCH USERS
router.get("/search/:user", isLoggedIn, async function (req, res) {
  const searchTerm = `^${req.params.user}`;
  const regex = new RegExp(searchTerm);

  let users = await userModel.find({
    username: { $regex: regex }
  });

  res.json(users);
});

// EDIT PROFILE PAGE
router.get("/edit", isLoggedIn, async function (req, res) {
  let user = await userModel.findOne({
    username: req.session.passport.user
  });

  res.render("edit", { footer: true, user });
});

// UPLOAD PAGE
router.get("/upload", isLoggedIn, async function (req, res) {
  let user = await userModel.findOne({
    username: req.session.passport.user
  });

  res.render("upload", { footer: true, user });
});

// UPDATE PROFILE
// UPDATE PROFILE
router.post("/update", isLoggedIn, upload.single("image"), async function (req, res) {
  try {
    const user = await userModel.findOne({
      username: req.session.passport.user
    });

    if (!user) {
      return res.status(404).send("User not found");
    }

    user.username = req.body.username;
    user.name = req.body.name;
    user.bio = req.body.bio;

    // Agar new picture select ki hai
    if (req.file) {
      user.picture = req.file.filename;
    }

    await user.save();

    req.login(user, function (err) {
      if (err) {
        return res.status(500).send(err.message);
      }

      res.redirect("/profile");
    });

  } catch (error) {
    console.log("Update error:", error);
    res.status(500).send(error.message);
  }
});

// CREATE POST OR STORY
router.post(
  "/post",
  isLoggedIn,
  upload.single("image"),
  async function (req, res) {
    try {
      const user = await userModel.findOne({
        username: req.session.passport.user
      });

      if (!req.file) {
        return res.status(400).send("Please select an image");
      }

      if (req.body.category === "post") {
        const post = await postModel.create({
          user: user._id,
          caption: req.body.caption,
          picture: req.file.filename
        });

        user.posts.push(post._id);
      } else if (req.body.category === "story") {
        const story = await storyModel.create({
          story: req.file.filename,
          user: user._id
        });

        user.stories.push(story._id);
      } else {
        return res.send("Invalid category");
      }

      await user.save();
      res.redirect("/feed");
    } catch (error) {
      console.log("Post error:", error);
      res.status(500).send(error.message);
    }
  }
);

// UPLOAD PROFILE IMAGE
router.post(
  "/upload",
  isLoggedIn,
  upload.single("image"),
  async function (req, res) {
    try {
      if (!req.file) {
        return res.status(400).send("Please select an image");
      }

      const user = await userModel.findOne({
        username: req.session.passport.user
      });

      user.picture = req.file.filename;
      await user.save();

      res.redirect("/edit");
    } catch (error) {
      console.log("Upload error:", error);
      res.status(500).send(error.message);
    }
  }
);

// REGISTER
router.post("/register", async function (req, res) {
  console.log("REGISTER ROUTE HIT");
  console.log("Received username:", req.body.username);

  try {
    if (!req.body.username || !req.body.password) {
      return res.status(400).send("Username and password are required");
    }

    const user = new userModel({
      username: req.body.username,
      email: req.body.email,
      name: req.body.name
    });

    await userModel.register(user, req.body.password);

    console.log("USER REGISTERED SUCCESSFULLY");

    req.login(user, function (err) {
      if (err) {
        console.log("Login after registration error:", err);
        return res.status(500).send(err.message);
      }

      return res.redirect("/profile");
    });

  } catch (error) {
    console.log("Registration error:", error);
    return res.status(400).send("Registration failed: " + error.message);
  }
});

// LOGIN
router.post(
  "/login",
  passport.authenticate("local", {
    successRedirect: "/feed",
    failureRedirect: "/login"
  })
);

// LOGOUT
router.get("/logout", function (req, res, next) {
  req.logout(function (err) {
    if (err) {
      return next(err);
    }

    res.redirect("/login");
  });
});

// CHECK LOGIN
function isLoggedIn(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }

  res.redirect("/login");
}

module.exports = router;
