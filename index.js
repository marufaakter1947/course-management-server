const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config(); 
const app = express();
const port = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());


const uri = `mongodb+srv://${process.env.DB_User}:${process.env.DB_Password}@firstcluster.6t8rb7j.mongodb.net/?appName=firstCluster`;



const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

async function run() {

    
const db = client.db("course-management-db");
const usersCollection = db.collection("users");



//register
app.post("/auth/register", async (req, res) => {
  const { name, email, password } = req.body;
  if(!email || !password) return res.status(400).send({ message: "Missing fields" });
  const existing = await usersCollection.findOne({ email });
  if(existing) return res.status(409).send({ message: "User exists" });
  const user = { name, email, password, createdAt: new Date() }; // store hashed password in prod
  const result = await usersCollection.insertOne(user);
  const inserted = await usersCollection.findOne({ _id: result.insertedId }, { projection: { password: 0 }});
  res.send(inserted);
});

//login
app.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if(!email || !password) return res.status(400).send({ message: "Missing fields" });
  const user = await usersCollection.findOne({ email });
  if(!user) return res.status(401).send({ message: "Invalid credentials" });
  if (user.password !== password) return res.status(401).send({ message: "Invalid credentials" });
  delete user.password;
  res.send(user);
});


  try {
    
    await client.connect(); 

    
    const db = client.db("course-management-db");
    const courseCollection = db.collection("courses"); 
    const enrolmentCollection = db.collection("enrolments"); 

app.get("/add-random-price", async (req, res) => {
  try {
    const courses = await courseCollection.find().toArray();

    const updates = courses.map(course => {
      const randomPrice = Math.floor(Math.random() * (5000 - 500 + 1)) + 500;

      return courseCollection.updateOne(
        { _id: course._id },
        { $set: { course_price: randomPrice } }
      );
    });

    await Promise.all(updates);

    res.send({ message: "Random price added to all courses!" });
  } catch (error) {
    console.log(error);
    res.status(500).send({ message: "Failed to add price", error });
  }
});

    app.get("/courses", async (req, res) => {
      const result = await courseCollection.find().toArray();
      res.send(result);
    });

    app.get("/courses/:id", async (req, res) => {
      const { id } = req.params;
      try {
        const objectId = new ObjectId(id);
        const result = await courseCollection.findOne({ _id: objectId });
        if (!result) {
            return res.status(404).send({ message: "Course not found" });
        }
        res.send(result);
      } catch (error) {
        res.status(400).send({ message: "Invalid Course ID format" });
      }
    });

    app.get("/my-created-courses", async (req, res) => {
      const instructor_email = req.query.email;

      if (!instructor_email) {
        return res.status(400).send({ message: "Instructor email is required" });
      }

      const result = await courseCollection
        .find({ instructor_email: instructor_email }) // 'donator_email' -> 'instructor_email'
        .toArray();
      res.send(result);
    });

    app.post("/courses", async (req, res) => {
      const data = req.body;
      data.course_creation_date = new Date(); 
      const result = await courseCollection.insertOne(data);
      res.send(result);
    });

    app.put("/courses/:id", async (req, res) => {
      const { id } = req.params;
      const data = req.body;
      try {
        const objectId = new ObjectId(id);
        const filter = { _id: objectId };

        const update = {
          $set: data,
        };

        const result = await courseCollection.updateOne(filter, update);
        res.send(result);
      } catch (error) {
        res.status(400).send({ message: "Invalid Course ID format" });
      }
    });

    app.delete("/courses/:id", async (req, res) => {
      const { id } = req.params;
      try {
        const objectId = new ObjectId(id);
        const filter = { _id: objectId };
        const result = await courseCollection.deleteOne(filter);
        res.send(result);
      } catch (error) {
        res.status(400).send({ message: "Invalid Course ID format" });
      }
    });

    app.get("/popular-courses", async (req, res) => {
      try {
        const courses = await courseCollection
          .find({ course_status: "Active" })
          .toArray();
        const sorted = courses.sort((a, b) => {
          return new Date(b.course_creation_date) - new Date(a.course_creation_date);
        });

        res.send(sorted.slice(0, 6));
      } catch (error) {
        console.error(error);
        res.status(500).send({ message: "Failed to load popular courses" });
      }
    });

    
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");

  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close(); 
  }
}
run().catch(console.dir);

app.get("/", (req, res) => {
  res.send("Course Management Server is Running");
});

app.listen(port, () => {
  console.log(`Course Management Server listening on port ${port}`);
});

