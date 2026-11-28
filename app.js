// Import the express module
import express from "express";

// Import mySQL2
import mysql2 from "mysql2";

// Import .env
import dotenv from "dotenv";
dotenv.config();

// Import express-session
import session from "express-session";

// Import server-side validation
import { validateForm } from "./validation.js";

// Create a connection pool
const pool = mysql2
  .createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
  })
  .promise();

// Create an instance of an express application
const app = express();

// Express session middleware
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 },
  }),
);

// Require login function
function requireLogin(req, res, next) {
  if (req.session.loggedIn) {
    next();
  } else {
    res.redirect("/login");
  }
}

// Define a port number
const PORT = 3002;

// Set view engine to EJS
app.set("view engine", "ejs");

// Add "middleware" to allow the app to parse form data access form data through req.body
app.use(express.urlencoded({ extended: true }));

// Enable static file serving
app.use(express.static("public"));

// Define a defaule route ("/")
app.get("/", (req, res) => {
  res.render("home");
});

// Define a login route
app.get("/login", (req, res) => {
  res.render("login", { error: null });
});

// Process the login form
app.post("/login", (req, res) => {
  const username = req.body.username;
  const password = req.body.password;

  // Compare them to the username and password stored in .env
  if (
    username === process.env.ADMIN_USER &&
    password === process.env.ADMIN_PASSWORD
  ) {
    // Remember that this user is logged in
    req.session.loggedIn = true;

    // Send them to the admin page
    res.redirect("/admin");
  } else {
    // Wrong username or password
    res.render("login", { error: "Invalid username or password" });
  }
});

// Define a logout route
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.redirect("/");
  });
});

app.get("/portfolio", (req, res) => {
  res.render("portfolio");
});

// Define Contact route
app.get("/contact", (req, res) => {
  res.render("contact");
});

// Define a conformation route
app.post("/confirm", async (req, res) => {
  try {
    const contact = req.body;
    contact.timestamp = new Date();

    console.log(contact);

    // Validate the data on the server
    const valid = validateForm(contact);
    if (!valid.isValid) {
      console.log(valid);
      res.render("contact", { errors: valid.errors, contact });
      return;
    }

    // Define a SQL query to INSERT a new contact
    const sql = `INSERT INTO contacts
  (fname, lname, email, email_format, mailing_list, job_title, company, linkedin_url, meet, other, message)
  VALUES (?,?,?,?,?,?,?,?,?,?,?)`;

    // Create an array of parameters from contact data
    const params = [
      contact.fname,
      contact.lname,
      contact.email,
      contact["email-format"],
      contact["mailing-list"] === "on" ? 1 : 0,
      contact["job-title"],
      contact.company,
      contact["linkedin-url"],
      contact["meet-question"],
      contact.other,
      contact.message,
    ];

    // Execute the query
    const [result] = await pool.execute(sql, params);

    // Get the id from the newly constructed rows
    contact.id = result.insertId;
    console.log("A new row was inserted with ID: " + contact.id);

    res.render("confirm", { contact });
  } catch (err) {
    console.error("An error occured");
    res.status(500).send("Error: " + err.message);
  }
});

// Define an admin route
app.get("/admin", requireLogin, async (req, res) => {
  try {
    const [contacts] = await pool.query(
      `SELECT * FROM contacts ORDER BY timestamp DESC`,
    );

    // Render the admin page
    res.render("admin", { contacts });
  } catch (err) {
    // If ANY error happened in the 'try' block, this code runs
    // Log the error to the server console (for developers to see)
    console.error("Database error occured");

    // Send an error response to the browser status(500) means "Internal Server Error"
    res.status(500).send("Database error: " + err.message);
  }
});
// Start the server on the designated port
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`),
);
