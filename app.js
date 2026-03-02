const express = require("express");
const mongoose=require("mongoose");
const path=require("path");
const Listing = require("./model/listing.js")
const initDB = require("./init/index.js");
const methodOverride= require("method-override");
const ejsMate=require("ejs-mate");
const wrapAsync= require("./Utils/wrapAsync.js");
const ExpressError= require("./Utils/expressError.js");
const {listingSchema}=require("./schema.js");

const app=express();

app.engine("ejs",ejsMate);
app.set("view engine","ejs");
app.set("views",path.join(__dirname,"views"));
app.use(methodOverride("_method"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname,"/public")));

main().then( ()=>{
    console.log("connect to db");
})
    .catch((err)=>{
    console.log(err);
});

async function main(){
    await mongoose.connect("mongodb://127.0.0.1:27017/wanderlust")
};

app.get("/",(req,res)=>{
  res.send("success! i am root.");
});

const validateListing=(req,res,next)=>{
    let {error}= listingSchema.validate(req.body);
    if(error){
        let errMsg= error.details.map((el)=>el.message).join(",");
        throw new ExpressError(400,errMsg);
    }else{
        next();
    }
};
//index route
app.get("/listings",wrapAsync(async (req,res)=>{
    let allListing = await Listing.find();
    res.render("listings/index.ejs",{allListing});
}));

//new route
app.get("/listings/new",(req,res)=>{
    res.render("listings/new.ejs");
});

//show route
app.get("/listings/:id", wrapAsync(async (req, res) => {
    let { id } = req.params;
    let listing = await Listing.findById(id);
    res.render("listings/show.ejs", { listing });
}));
//create route
app.post("/listings",validateListing,wrapAsync(async(req,res,next)=>{
    const newListing= new Listing(req.body.listing);
    await newListing.save();
    res.redirect("/listings");
}));
// EDIT ROUTE
app.get("/listings/:id/edit",wrapAsync(async (req, res) => {
    const { id } = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit.ejs", { listing });
}));
//update route
app.put("/listings/:id",validateListing, wrapAsync(async(req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndUpdate(id, req.body.listing);
    res.redirect(`/listings/${id}`);
}));

app.delete("/listings/:id",wrapAsync(async(req,res)=>{
    let {id}=req.params;
    let delListing =await Listing.findByIdAndDelete(id);
    console.log(delListing)
    res.redirect("/listings");
}));

// app.get("/testListing",async (req,res)=>{
//     let simplelisting = new Listing({
//          title:"MY new village",
//          desciption:"By the beach",
//          price:1200,
//          location:"Calangute Goa",
//          country:"India",
//     });

//     await simplelisting.save();
//     res.send("Sample was saved");

// });
app.use((req,res,next)=>{
  next(new ExpressError(404,"Page Not Found"));
});

app.use((err,req,res,next)=>{
  const { status = 500, message = "Something went wrong!" } = err;
//   res.status(status).send(message);
 res.render("listings/error",{err});
});

app.listen(8080,()=>{
    console.log("listening on port 8080!");
});