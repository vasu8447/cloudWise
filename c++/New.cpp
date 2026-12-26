#include <iostream>
using namespace std;

class A {
public:
    void show() {
        cout << "Parent Class A";
    }
};

class B : public A {
    public:
    void showC() {
        cout << "\nClass C";
};

int main() {
    B obj;
    obj.showA();
    obj.showB();
    obj.showC(); 
       return 0;
};