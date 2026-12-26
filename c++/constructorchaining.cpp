#include<iostream>
using namespace std;
class student{
    public:
    int roll;
    int marks;
    student(): student(101,80){
        cout<<"Default constructor called"<<endl;
    }
        student(int r,int m){
            roll = r;
            marks = m;
            cout<<"Parameterized constructor called"<<endl;
        }
        void display(){
            cout<<"Roll:"<<roll<<endl;
            cout<<"Marks:"<<marks<<endl;
        }
}
int main(){
 student s1;
 s1.display();
 return 0;
}