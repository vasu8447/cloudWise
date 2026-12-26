#include <iostream>

class Object {
public:
    Object() {
        std::cout << "Constructor: " << this << '\n';
    }

    ~Object() {
        std::cout << "Destructor:  " << this << '\n';
    }
};

int main() {
    Object* objects = new Object[3];

    // Addresses can be stored through Object pointers.
    Object* p1 = &objects[0];
    Object* p2 = &objects[1];
    Object* p3 = &objects[2];

    std::cout << "p1 = " << p1 << '\n';
    std::cout << "p2 = " << p2 << '\n';
    std::cout << "p3 = " << p3 << '\n';

    // BUG: delete[] objects; is missing.
}

