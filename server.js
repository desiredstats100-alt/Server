const express  = require("express");
const mongoose = require("mongoose");
const bcrypt   = require("bcryptjs");
const cors     = require("cors");

const app = express();
app.use(cors());
app.use(express.json());


/* =========================================
   MONGODB ATLAS CONNECTION
========================================= */
mongoose
  .connect("mongodb+srv://FarmDatabase:dubaibabu123@farm.tlipjkq.mongodb.net/greenfield?appName=Farm")
  .then(() => console.log("MongoDB Atlas connected"))
  .catch(err => console.log(err));


/* =========================================
   USER SCHEMA & MODEL
========================================= */
const userSchema = new mongoose.Schema({
  email:    { type: String, unique: true },
  password: String,
  role:     { type: String, default: "customer" }
});

const User = mongoose.model("User", userSchema);


/* =========================================
   PURCHASE SCHEMA & MODEL
========================================= */
const purchaseSchema = new mongoose.Schema({
  customer: {
    fname:    String,
    lname:    String,
    email:    String,
    phone:    String,
    address1: String,
    address2: String,
    city:     String,
    postcode: String
  },
  items: [
    {
      id:    String,
      name:  String,
      price: Number,
      qty:   Number,
      img:   String
    }
  ],
  delivery: {
    kind: String,
    cost: Number
  },
  total:     Number,
  createdAt: { type: Date, default: Date.now }
});

const Purchase = mongoose.model("Purchase", purchaseSchema);


/* =========================================
   SIGNUP
========================================= */
app.post("/signup", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.json({ message: "Email already registered" });
    }

    const hashed = await bcrypt.hash(password, 10);
    const user   = new User({
      email,
      password: hashed,
      role: role || "customer"
    });
    await user.save();

    res.json({ message: "User created" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error creating user" });
  }
});


/* =========================================
   LOGIN
========================================= */
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({ message: "User not found" });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.json({ message: "Incorrect password" });
    }

    res.json({
      message: "Login successful",
      email:   user.email,
      role:    user.role
    });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error logging in" });
  }
});


/* =========================================
   PLACE ORDER
========================================= */
app.post("/checkout", async (req, res) => {
  try {
    const d = req.body;
    console.log("RECEIVED ORDER:", d);

    const purchase = new Purchase({
      customer: {
        fname:    d.fname,
        lname:    d.lname,
        email:    d.email,
        phone:    d.phone,
        address1: d.address1,
        address2: d.address2,
        city:     d.city,
        postcode: d.postcode
      },
      items:    d.items,
      delivery: {
        kind: d.deliveryType,
        cost: d.deliveryCost
      },
      total: d.total
    });

    await purchase.save();

    res.json({ message: "Order saved successfully", orderId: purchase._id });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error saving order" });
  }
});


/* =========================================
   GET PURCHASES BY EMAIL  (customer view)
========================================= */
app.get("/purchases/:email", async (req, res) => {
  try {
    const purchases = await Purchase
      .find({ "customer.email": req.params.email })
      .sort({ createdAt: -1 });

    res.json(purchases);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Error fetching purchases" });
  }
});


/* =========================================
   GET ALL ORDERS  (admin / optional filter)
========================================= */
app.get("/orders", async (req, res) => {
  try {
    const query     = req.query.email ? { "customer.email": req.query.email } : {};
    const purchases = await Purchase.find(query).sort({ createdAt: -1 });

    console.log("Orders found:", purchases.length);
    res.json(purchases);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching orders" });
  }
});


/* =========================================
   START SERVER
========================================= */
app.listen(3000, () => {
  console.log("Server running on port 3000");
});
