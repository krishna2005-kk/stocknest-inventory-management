// function Validation(values) {
//     let error = {};
//     // const email_pattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

//     if (values.name === "") {
//         error.name = "Name should not be empty";
//     } else {
//         error.name = "";
//     }

//     // if (values.email === "") {
//     //   error.email = "Email should not be empty";
//     // } else if (!email_pattern.test(values.email)) {
//     //   error.email = "Email didn't match";
//     // } else {
//     //   error.email = "";
//     // }


//     if (values.password === "") {
//         error.password = "Password should not be empty";
//     } else {
//         error.password = "";
//     }
//     return error;
// }

// export default Validation;

// SignupValidation.js
const Validation = (values) => {
    const errors = {};

    if (!values.username.trim()) {
        errors.username = "Username is required";
    }
    if (!values.email.trim()) {
        errors.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(values.email)) {
        errors.email = "Email is invalid";
    }
    if (!values.password) {
        errors.password = "Password is required";
    } else if (values.password.length < 6) {
        errors.password = "Password must be at least 6 characters";
    }

    return errors;
};

export default Validation;

