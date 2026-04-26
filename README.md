# Team Number #30
## Team Members
- Καραγιώργος Παύλος 1115202200062
- Μαλιώτη-Θερμού Αδαμαντία 1115202200090
- Μούτη Σεμέλη-Γεωργία 1115202200102

## Github Repo Link
[GitHub](https://github.com/SemeliMouti/EAM)

## Instructions to run 
 - on one terminal for the db : npx json-server --watch db.json --port 3001
 - on another terminal for the site : npm start
## Οverall Implementation 

We loyally followed the assignment's instructions and our implementation on A2. The site is very much alike the images that we delivered on A2 and the flow is like the one we discussed on the oral exam. For more detailed navigation across the site watch our video. Every page-action wanted is implemented and with, what we believe at least, great detail.
However there are some known issues-compromises : 

- Search on the navbar works as follows. 
    - When you are not logged in you can only successfully check for main pages like Vets or Owners main pages or Contact or Lost Pets Page but not for any Role specific pages like Health Booklet.
    - When you are logged in as a Vet or an Owner you can access all of the above plus the role-specific pages for your role. For instance your pets Health Booklet if you are an Owner or your reviews if you are a Vet.

- Please wait for the automatic redirection to happen when prompted to as bugs occur some times if you do not.

- About reviews the review only happens on confirmed appointments that are passed which unfortunately means that time has to pass (based on the date) which means you have to wait for the day of the appointment to pass in order to review it or hardcode the appointemnt (dumb for testing we realized too late). However in the video the functionality of the reviewing is very much shown on a previous hardcoded appointment in the end of the video.


## Codes for testing logging in 
- Vet 
    - email mm@email.com
    - password m123456
- Owner 
    - email sm@email.com
    - password sm1234


## PS 
We are very sorry for the long video submission we didn't have time to properly write an in time script and film it . It was very last minute again we are sorry.
