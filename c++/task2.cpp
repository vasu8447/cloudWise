#include <iostream>
using namespace std;

class Rectangle {
    int length, breadth;

public:
    void setData();
    int area();
    void display();
};

// Function definitions outside the class

void Rectangle::setData() {
    cout << "Enter length: ";
    cin >> length;

    cout << "Enter breadth: ";
    cin >> breadth;
}

int Rectangle::area() {
    return length * breadth;
}

void Rectangle::display() {
    cout << "Length = " << length << endl;
    cout << "Breadth = " << breadth << endl;
    cout << "Area = " << area() << endl;
}

int main() {
    Rectangle r;

    r.setData();
    r.display();

    return 0;
}