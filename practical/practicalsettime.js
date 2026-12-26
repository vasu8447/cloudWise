const http = require('http');

const server = http.createServer((req, res)=>{
    req.writehead (200,{'content-type':'text/html'});

    res.end('<h1>hello class<h1>');

});
server.listen(3000,() =>{
    console.log('server is running on port 3000')
});
