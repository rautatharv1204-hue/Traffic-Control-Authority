// Login page logic: email/password -> mock OTP -> verify -> dashboard
(function () {
  "use strict";

  const stepLogin = document.getElementById("step-login");
  const stepOtp = document.getElementById("step-otp");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const btnSendOtp = document.getElementById("btn-send-otp");
  const btnVerify = document.getElementById("btn-verify");
  const loginMsg = document.getElementById("login-msg");
  const otpMsg = document.getElementById("otp-msg");
  const otpDigits = Array.from(document.querySelectorAll(".otp-digit"));

  let currentEmail = "";

  function setMsg(el, text, type) {
    el.textContent = text;
    el.className = "msg" + (type ? " " + type : "");
  }

  async function sendOtp() {
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    if (!email || !email.includes("@")) {
      setMsg(loginMsg, "Please enter a valid email address.", "error");
      return;
    }
    if (!password) {
      setMsg(loginMsg, "Please enter your password.", "error");
      return;
    }

    btnSendOtp.disabled = true;
    btnSendOtp.textContent = "Sending...";

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");

      currentEmail = email;
      stepLogin.classList.remove("active");
      stepOtp.classList.add("active");
      setMsg(otpMsg, "OTP sent. Check the server console.", "success");
      otpDigits[0].focus();
    } catch (err) {
      setMsg(loginMsg, err.message, "error");
    } finally {
      btnSendOtp.disabled = false;
      btnSendOtp.textContent = "Send OTP →";
    }
  }

  async function verifyOtp() {
    const code = otpDigits.map((d) => d.value).join("");

    if (code.length !== 6 || !/^\d{6}$/.test(code)) {
      setMsg(otpMsg, "Please enter the full 6-digit OTP.", "error");
      return;
    }

    btnVerify.disabled = true;
    btnVerify.textContent = "Verifying...";

    try {
      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: currentEmail, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");

      localStorage.setItem("tca_token", data.token);
      localStorage.setItem("tca_email", data.email);
      setMsg(otpMsg, "Verified! Redirecting...", "success");

      setTimeout(() => {
        window.location.href = "/dashboard.html";
      }, 500);
    } catch (err) {
      setMsg(otpMsg, err.message, "error");
      btnVerify.disabled = false;
      btnVerify.textContent = "Verify & Enter →";
    }
  }

  // OTP digit UX: auto-advance, backspace, paste
  otpDigits.forEach((input, idx) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 1);
      if (input.value && idx < otpDigits.length - 1) {
        otpDigits[idx + 1].focus();
      }
    });

    input.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !input.value && idx > 0) {
        otpDigits[idx - 1].focus();
      }
      if (e.key === "Enter") {
        verifyOtp();
      }
    });

    input.addEventListener("paste", (e) => {
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData)
        .getData("text")
        .replace(/\D/g, "")
        .slice(0, 6);
      text.split("").forEach((ch, i) => {
        if (otpDigits[i]) otpDigits[i].value = ch;
      });
      const next = Math.min(text.length, otpDigits.length - 1);
      otpDigits[next].focus();
    });
  });

  btnSendOtp.addEventListener("click", sendOtp);
  btnVerify.addEventListener("click", verifyOtp);

  emailInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") passwordInput.focus();
  });
  passwordInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendOtp();
  });
})();
