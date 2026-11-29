export function validateForm(data) {
  const errors = [];

  if (data.fname.trim() === "") {
    errors.push("First name must not be blank");
  }

  if (data.lname.trim() === "") {
    errors.push("Last name must not be blank");
  }

  const validMeet = ["event", "linkedin", "referral", "other"];
  if (!validMeet.includes(data["meet-question"])) {
    errors.push("Meeting question selector must be from the dropdown");
  }

  const validEmailFormat = ["html", "text"];
  if (data['mailing-list'] === 'on' && !validEmailFormat.includes(data["email-format"])) {
    errors.push("Email format must be HTML or Text");
  }

  // Return result
  console.log(errors);
  return {
    isValid: errors.length === 0,
    errors,
  };
}
