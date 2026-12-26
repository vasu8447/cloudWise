

// function App() {
//   return (
//     <div>
//       <Header />
//       <Student />
//     </div>
//   );
// }

// export default App;
// function student (props){
//   return(
//     <div>
//       <h2>student details</h2>
//       <p>name:{props.name}</p>
//       <p>course:{props.course}</p>
//       <p>attandence:{attandence}</p>
      
//     </div>
//   )
// }
// function app(){
//   return(
//     <div>
//       <header/>
//       <student
//       name="vasu jindal" 
//       course="btech CSE"
//       attandance={90}
//       />

//     </div>
//   );
// }
// export default app;

// function app(){
//   function showMessage(){
//     alert("welcome to react event handling");
//   }
  
//   return(

//     <div>
//       <h1>react event example </h1>
//       <button onClick={showMessage}>
//         click me

//       </button>
//     </div>
//   )
// }
// export default app;
import { useState } from 'react';

function App(){
  const [name, setName] = useState('');
  const [roll, setRoll]=  useState('');


  function nameChange(event){
    setName(event.target.value);
  }
    function rollChange(event){
    setRoll(event.target.value)

  }
  return(
    <div>
      <h2>Student name</h2>
      <input type="text"
      value={name} onChange={nameChange}
  
      placeholder="write your name">
      </input>
      <h2>Student name is {name}</h2>
      
    </div>
    

 
  );


}
export default App;









