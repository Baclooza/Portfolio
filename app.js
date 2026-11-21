// Import the express module
import express from "express";

// Import mySQL2
import mysql2 from "mysql2";

// Import .env
import dotenv from "dotenv";
dotenv.config();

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

// Define Contact route
app.get("/contact", (req, res) => {
  res.render("contact");
});

// Define a conformation route
app.post("/confirm", async (req, res) => {
  const contact = req.body;
  contact.timestamp = new Date();

  console.log(contact);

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
});

// Define an admin route
app.get("/admin", async (req, res) => {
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
