import './App.css';
import Login from './Loginform/Login';
import RegisterForm from './Registerform/RegisterForm';
import Mainpage from './mainpage/Mainpage';
import ConfirmSignUp from './Registerform/ConfirmSignup';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from "react";
import { fetchAuthSession } from "aws-amplify/auth";
import UserProfile from './Profile/UserProfile';
import Setting from './Profile/Setting';
import Changepass from './Profile/changepass';
import MessagePage from './Message/MessagePage';
import AddFriend from './mainpage/Addfriend';
import Dashboard from './DashBoard/Dashboard';
import Changeavatar from './Profile/Changeavatar';
import ChangeEmail from './Profile/changeEmail';

function App() {
  return (
    <>
      <Router>
        <Routes>
          <Route path="/" element={<Mainpage />} />
          <Route path="/login" element ={<Login/>} />
          <Route path="/register" element={<RegisterForm />} />
          <Route path="/Confirm" element={<ConfirmSignUp/>}/>
          <Route path="/profile" element={<UserProfile/>}/>
          <Route path="/setting" element={<Setting/>}/>
          <Route path="/changepassword" element ={<Changepass/>}/>
          <Route path="/messagepage" element ={<MessagePage/>}/>
          <Route path="/friends" element = {<AddFriend/>}/>
          <Route path="/dashboard"element={<Dashboard /> }/>
          <Route path="/changeavatar" element ={<Changeavatar/>}/>
          <Route path ="/changeemail" element ={<ChangeEmail/>}/>
        </Routes>
      </Router>
    </>
  )
}

export default App
