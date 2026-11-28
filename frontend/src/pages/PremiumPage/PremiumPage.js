import React, { useEffect, useState } from "react";
import axios from "axios";
import "./PremiumPage.css";
import image from "../../images/stock.jpg";
import { Url, config } from "../../Url";
import moment from "moment";
import SuccessPage from "./SuccessPage"; // Import the SuccessPage as a modal

const PremiumPage = () => {
  const [expiryDate, setExpiryDate] = useState(null);
  const [daysLeft, setDaysLeft] = useState(0);
  const [isPaymentSuccess, setIsPaymentSuccess] = useState(false); // State to control modal visibility
  const [paymentDetails, setPaymentDetails] = useState({}); // State to store payment details
  const [isLoading, setIsLoading] = useState(false); // Loading state
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [paymentError, setPaymentError] = useState("");

  // Fetch subscription data
  const fetchSubscriptionData = async () => {
    setIsLoading(true); // Start loading
    try {
      const response = await axios.get(`${Url}/user`, config);
      const fetchedDate = response.data.payload[0].expiryDate;
      setExpiryDate(fetchedDate);

      // Calculate remaining days
      const today = moment();
      const expiryMoment = moment(fetchedDate, "YYYY-MM-DD");
      const diffDays = expiryMoment.diff(today, "days");
      setDaysLeft(diffDays + 1);
    } catch (error) {
      console.error("Error fetching subscription data:", error);
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  useEffect(() => {
    fetchSubscriptionData();
  }, []);

  // Load Razorpay script
  const loadScript = (src) => {
    if (window.Razorpay) return Promise.resolve(true);
    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = src;
      script.onload = () => {
        resolve(true);
      };
      script.onerror = () => {
        resolve(false);
      };
      document.body.appendChild(script);
    });
  };

  // Handle payment success
  const handlePaymentSuccess = (paymentId, amount, status) => {
    setPaymentDetails({ paymentId, amount, status });
    setIsPaymentSuccess(true); // Show the modal
  };

  // Close the modal
  const closeModal = () => {
    setIsPaymentSuccess(false); // Hide the modal
  };

  // Display Razorpay payment form
  const displayRazorpay = async (planId, planName) => {
    if (isPaymentLoading) return;
    setPaymentError("");
    setIsPaymentLoading(true);

    try {
      const sdkLoaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!sdkLoaded) throw new Error("Razorpay checkout could not load. Check your internet connection.");

      const orderResult = await axios.post(`${Url}/payment/createOrder`, { planId }, config);
      const { amount: orderAmount, id: orderId, currency, key_id: keyId } = orderResult.data || {};
      if (!orderAmount || !orderId || !currency || !keyId) {
        throw new Error("The server returned incomplete payment order details.");
      }

      const paymentObject = new window.Razorpay({
        key: keyId,
        amount: String(orderAmount),
        currency,
        name: "Stocknest",
        description: planName,
        image,
        order_id: orderId,
        handler: async (response) => {
          try {
            const verification = await axios.post(`${Url}/payment/verifyPayment`, {
              orderCreationId: orderId,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpayOrderId: response.razorpay_order_id,
              razorpaySignature: response.razorpay_signature,
            }, config);

            if (verification.data.msg !== "success") {
              throw new Error(verification.data.error || "Payment verification failed.");
            }

            handlePaymentSuccess(response.razorpay_payment_id, orderAmount / 100, "success");
            await fetchSubscriptionData();
          } catch (error) {
            setPaymentError(error.response?.data?.error || error.message || "Payment verification failed.");
          } finally {
            setIsPaymentLoading(false);
          }
        },
        modal: {
          ondismiss: () => setIsPaymentLoading(false),
        },
        prefill: { name: "", email: "", contact: "" },
        theme: { color: "#d3dc00" },
      });

      paymentObject.on("payment.failed", (event) => {
        setPaymentError(event.error?.description || "Payment failed. Please try again.");
        setIsPaymentLoading(false);
      });
      paymentObject.open();
    } catch (error) {
      setPaymentError(error.response?.data?.error || error.response?.data?.message || error.message || "Could not start checkout.");
      setIsPaymentLoading(false);
    }
  };

  return (
    <div className="premium-container">
      {/* Header Section */}
      <header className="premium-header">
        <h1 className="premium-title">Upgrade to Premium</h1>
        <p className="premium-description">
          Unlock advanced features and take your business to the next level with our premium plans.
        </p>
        {paymentError && <p className="payment-error" role="alert">{paymentError}</p>}

        {/* Plan Expiry Section */}
        <div className="plan-expiry">
          {isLoading ? (
            <p>Loading...</p>
          ) : (
            <p>
              {expiryDate ? (
                moment(expiryDate).isAfter(moment()) ? (
                  <>
                    <span className="expiry-date active-plan">
                      Your plan expires on {moment(expiryDate).format("DD MMM YYYY")}
                    </span>
                    <br />
                    <span className="days-left">({daysLeft} days remaining)</span>
                  </>
                ) : (
                  <>
                    <span className="expiry-date expired-plan">
                      Your plan expired on {moment(expiryDate).format("DD MMM YYYY")}
                    </span>
                    <br />
                    <span className="days-left">Upgrade now to continue!</span>
                  </>
                )
              ) : (
                <span className="no-subscription">
                  No active subscription. Choose a plan to get started!
                </span>
              )}
            </p>
          )}
        </div>
      </header>

      {/* Pricing Cards Section */}
      <div className="pricing-cards">
        {/* 1 Month Plan */}
        <div style={{ backgroundColor: "#ffecec" }} className="pricing-card">
          <div className="card-header">
            <h2 className="plan-title">1 Month Plan</h2>
            <p className="plan-subtitle">Perfect for short-term needs</p>
          </div>
          <div className="card-body">
            <p className="plan-price">₹499 <span className="plan-duration">/ month</span></p>
            <ul className="plan-features">
              <li>Access to all features</li>
              <li>Priority customer support</li>
              <li>Unlimited bill generation</li>
              <li>Advanced reporting tools</li>
            </ul>
            <button
              onClick={() => displayRazorpay("month", "1 Month Plan")}
              disabled={isPaymentLoading}
              className="buy-now-button"
            >
              {isPaymentLoading ? "Processing..." : "Buy Now"}
            </button>
          </div>
        </div>

        {/* 3 Months Plan */}
        <div style={{ backgroundColor: "rgb(239 255 236)" }} className="pricing-card popular-card">
          <div className="popular-badge">Most Popular</div>
          <div className="card-header">
            <h2 className="plan-title">3 Months Plan</h2>
            <p className="plan-subtitle">Great value for small businesses</p>
          </div>
          <div className="card-body">
            <p className="plan-price">₹1299 <span className="plan-duration">/ 3 months</span></p>
            <ul className="plan-features">
              <li>Access to all features</li>
              <li>Priority customer support</li>
              <li>Unlimited bill generation</li>
              <li>Advanced reporting tools</li>
              <li>Save 10% compared to monthly billing</li>
            </ul>
            <button
              onClick={() => displayRazorpay("quarter", "3 Months Plan")}
              disabled={isPaymentLoading}
              className="buy-now-button"
            >
              {isPaymentLoading ? "Processing..." : "Buy Now"}
            </button>
          </div>
        </div>

        {/* 1 Year Plan */}
        <div style={{ backgroundColor: "rgb(255 248 214)" }} className="pricing-card">
          <div className="card-header">
            <h2 className="plan-title">1 Year Plan</h2>
            <p className="plan-subtitle">Best for long-term growth</p>
          </div>
          <div className="card-body">
            <p className="plan-price">₹4999 <span className="plan-duration">/ year</span></p>
            <ul className="plan-features">
              <li>Access to all features</li>
              <li>Priority customer support</li>
              <li>Unlimited bill generation</li>
              <li>Advanced reporting tools</li>
              <li>Save 25% compared to monthly billing</li>
            </ul>
            <button
              onClick={() => displayRazorpay("year", "1 Year Plan")}
              disabled={isPaymentLoading}
              className="buy-now-button"
            >
              {isPaymentLoading ? "Processing..." : "Buy Now"}
            </button>
          </div>
        </div>
      </div>

      {/* Additional Features Section */}
      <section className="additional-features">
        <h2 className="features-title">Why Choose Premium?</h2>
        <div className="features-grid">
          <div className="feature-card">
            <i className="fas fa-chart-line feature-icon"></i>
            <h3 className="feature-title">Advanced Analytics</h3>
            <p className="feature-description">
              Get detailed insights and reports to grow your business.
            </p>
          </div>
          <div className="feature-card">
            <i className="fas fa-headset feature-icon"></i>
            <h3 className="feature-title">Priority Support</h3>
            <p className="feature-description">
              Dedicated support team available 24/7 to assist you.
            </p>
          </div>
          <div className="feature-card">
            <i className="fas fa-shield-alt feature-icon"></i>
            <h3 className="feature-title">Enhanced Security</h3>
            <p className="feature-description">
              Your data is safe with our advanced security measures.
            </p>
          </div>
        </div>
      </section>

      {/* Payment Success Modal */}
      {isPaymentSuccess && (
        <SuccessPage
          paymentId={paymentDetails.paymentId}
          amount={paymentDetails.amount}
          status={paymentDetails.status}
          onClose={closeModal}
        />
      )}
    </div>
  );
};

export default PremiumPage;
