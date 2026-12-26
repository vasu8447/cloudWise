class student{

    constructor(rollno,name,marks){
    this.rollNo= rollNo;
    this.name= name;
    this.marks;
    
    ]

displayResult(){
    console.log("rollNO"+this.rollNo);
    console.log("name"+this.name);
    console.log("marks"+this.marks);

    if (this.marks>=30){
        console.log("pass");
    }
    else
        console.log("fail");
    }

    console.log("...........");
l  }

}
let student1 = new student (30,"kamran",45);
let studdnt2 = new student (40,"kartikey",50);
let student3 = new student (35,"ansh",45);

  student1.displayResult();
  student2.displayResult();
  student3.displayResult();

</Script>
</body>
</html>