#include <iostream>
using namespace std;

class student {
public:
    int add(int a, int b) {
        return a + b;
    }

    float add(float a, float b) {
        return a + b;
    }

    double add(double a, double b) {
        return a + b;
    }
};

int main() {    
    student c;

    cout << "Integer Addition: " << c.add(10, 20) << endl;
    cout << "Float Addition: " << c.add(2.5f, 3.5f) << endl;
    cout << "Double Addition: " << c.add(4.5, 5.5) << endl;

    return 0;
} 0
