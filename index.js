const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { MongoClient, ServerApiVersion } = require('mongodb');
const cookieParser = require('cookie-parser');
require('dotenv').config();
const app = express();
const port = process.env.PORT || 5000;

const uri = `mongodb://${process.env.DB_USER}:${process.env.DB_PASS}@ac-boowupy-shard-00-00.khxxhhr.mongodb.net:27017,ac-boowupy-shard-00-01.khxxhhr.mongodb.net:27017,ac-boowupy-shard-00-02.khxxhhr.mongodb.net:27017/?ssl=true&replicaSet=atlas-xoozez-shard-0&authSource=admin&appName=Cluster0`;

app.use(cors({
  origin: ['http://localhost:5173'],
  credentials: true,
}));
app.use(express.json());
app.use(cookieParser());

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});
async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    // await client.connect();
    // Send a ping to confirm a successful connection
    // Database and Collections
    const userCollection = client.db('voltanoid').collection('users');
    // Middleware to verify JWT token
    const verifyToken = (req, res, next) => {
      const token = req?.cookies?.token;
      // console.log(token);
      if (!token) {
        return res.status(401).send({ message: "Not Authorized" })
      }
      jwt.verify(token, process.env.ACCESS_WEB_TOKEN, (err, decoded) => {
        if (err) {
          console.log(err);
          return res.status(403).send("Unauthorized Access!");
        }
        // console.log('Value in the token', decoded);
        req.user = decoded;
        next();
      });
    }
    // Admin verification middleware
    const verifyAdmin = async (req, res, next) => {
      const email = req.user.email;
      const query = { email: email }
      const user = await userCollection.findOne(query);
      const isAdmin = user?.role === 'admin';
      if (!isAdmin) {
        return res.status(403).send({ message: "Forbidden Access" });
      }
      next();
    }

    // Authentication related APIs
    app.post('/jwt', async (req, res) => {
      const user = req?.body;
      const token = jwt.sign(user, process.env.ACCESS_WEB_TOKEN, { expiresIn: '24h' });
      res.cookie('token', token, {
        httpOnly: true,
        secure: true,
        sameSite: "none"
      }).send({ success: true });
    });
    // Logout API
    app.post('/logout', async (req, res) => {
      const user = req.body;
      console.log(user);
      res.clearCookie('token', { maxAge: 0 }).send({ success: true });
    });

    // User addition API
    app.post('/users', async (req, res) => {
      const user = req.body;
      const result = await userCollection.insertOne(user);
      res.send(result);
    });

    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('VoltaNoid-Server is running');
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});